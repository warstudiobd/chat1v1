import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export type ReportAction = 'DISMISS' | 'BAN_ACCOUNT' | 'BAN_DEVICE';

/** Ban length in hours, 1 to 1 year. null means permanent. */
function expiryFrom(durationHours: number | null | undefined): Date | null {
  if (durationHours === null || durationHours === undefined) return null;
  if (!Number.isInteger(durationHours) || durationHours < 1 || durationHours > 8760) {
    throw new BadRequestException('durationHours must be an integer from 1 to 8760, or null for permanent');
  }
  return new Date(Date.now() + durationHours * 3_600_000);
}

@Injectable()
export class ModerationService {
  constructor(private prisma: PrismaService) {}

  /** Any signed-in user can report another user. One open report per reporter and target. */
  async report(reporterId: string, b: { targetUserId: string; roomId?: string; reason: string; details?: string }) {
    if (reporterId === b.targetUserId) throw new BadRequestException('You cannot report yourself');
    const target = await this.prisma.user.findUnique({ where: { id: b.targetUserId } });
    if (!target) throw new NotFoundException('User not found');
    const dupe = await this.prisma.report.findFirst({
      where: { reporterId, targetUserId: b.targetUserId, status: 'OPEN' },
    });
    if (dupe) throw new ConflictException('You already have an open report for this user');
    return this.prisma.report.create({
      data: {
        reporterId,
        targetUserId: b.targetUserId,
        roomId: b.roomId ?? null,
        reason: b.reason,
        details: b.details ?? null,
      },
    });
  }

  listReports(status: 'OPEN' | 'ACTIONED' | 'DISMISSED' = 'OPEN') {
    return this.prisma.report.findMany({
      where: { status },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: {
        reporter: { select: { id: true, uid: true, username: true } },
        targetUser: { select: { id: true, uid: true, username: true, lastDeviceId: true, isBanned: true } },
      },
    });
  }

  /**
   * Resolve a report. Dismiss it, or ban the reported account or device.
   * Staff ban actions use the same rules as banUser().
   */
  async actionReport(
    staffId: string,
    reportId: string,
    b: { action: ReportAction; durationHours?: number | null; reason?: string },
  ) {
    const report = await this.prisma.report.findUnique({ where: { id: reportId } });
    if (!report) throw new NotFoundException('Report not found');
    if (report.status !== 'OPEN') throw new BadRequestException('Report is already handled');

    if (b.action === 'DISMISS') {
      return this.prisma.report.update({
        where: { id: reportId },
        data: { status: 'DISMISSED', handledById: staffId, handledAt: new Date() },
      });
    }

    const ban = await this.banUser(staffId, {
      scope: b.action === 'BAN_DEVICE' ? 'DEVICE' : 'ACCOUNT',
      userId: report.targetUserId,
      durationHours: b.durationHours,
      reason: b.reason ?? 'Reported by user',
    });
    await this.prisma.report.update({
      where: { id: reportId },
      data: { status: 'ACTIONED', handledById: staffId, handledAt: new Date() },
    });
    return { report: reportId, ban };
  }

  /**
   * Ban an account or device for a set time, or permanently.
   * DEVICE bans use the target user's last seen device unless deviceId is given.
   */
  async banUser(
    staffId: string,
    b: { scope: 'ACCOUNT' | 'DEVICE'; userId?: string; deviceId?: string; durationHours?: number | null; reason: string },
  ) {
    if (!b.reason?.trim()) throw new BadRequestException('A reason is required');
    const expiresAt = expiryFrom(b.durationHours);

    let deviceId = b.deviceId ?? null;
    if (b.scope === 'DEVICE' && !deviceId) {
      if (!b.userId) throw new BadRequestException('Provide userId or deviceId for a device ban');
      const u = await this.prisma.user.findUnique({ where: { id: b.userId } });
      if (!u) throw new NotFoundException('User not found');
      deviceId = u.lastDeviceId;
      if (!deviceId) throw new BadRequestException('No known device for this user yet');
    }
    if (b.scope === 'ACCOUNT') {
      if (!b.userId) throw new BadRequestException('userId is required for an account ban');
      if (!(await this.prisma.user.findUnique({ where: { id: b.userId } }))) throw new NotFoundException('User not found');
    }

    const ban = await this.prisma.ban.create({
      data: {
        scope: b.scope,
        userId: b.scope === 'ACCOUNT' ? b.userId! : (b.userId ?? null),
        deviceId: b.scope === 'DEVICE' ? deviceId : null,
        reason: b.reason.trim(),
        issuedById: staffId,
        expiresAt,
      },
    });
    if (b.scope === 'ACCOUNT' && b.userId) {
      await this.prisma.user.update({ where: { id: b.userId }, data: { isBanned: true } });
    }
    return ban;
  }

  listBans(active = true) {
    const now = new Date();
    return this.prisma.ban.findMany({
      where: active
        ? { liftedAt: null, AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }] }
        : {},
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: { user: { select: { id: true, uid: true, username: true } } },
    });
  }

  /** Lift a single ban (account or device). */
  async liftBan(staffId: string, banId: string) {
    const ban = await this.prisma.ban.findUnique({ where: { id: banId } });
    if (!ban) throw new NotFoundException('Ban not found');
    if (ban.liftedAt) throw new BadRequestException('Ban is already lifted');
    const updated = await this.prisma.ban.update({
      where: { id: banId },
      data: { liftedAt: new Date(), liftedById: staffId },
    });
    if (ban.scope === 'ACCOUNT' && ban.userId) await this.syncIsBanned(ban.userId);
    return updated;
  }

  /** Unban a user: lifts every active account ban on that user. Device bans stay until lifted. */
  async unbanUser(staffId: string, userId: string) {
    if (!(await this.prisma.user.findUnique({ where: { id: userId } }))) throw new NotFoundException('User not found');
    const now = new Date();
    const res = await this.prisma.ban.updateMany({
      where: { userId, scope: 'ACCOUNT', liftedAt: null, AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }] },
      data: { liftedAt: now, liftedById: staffId },
    });
    await this.syncIsBanned(userId);
    return { userId, liftedCount: res.count };
  }

  /** Keep users.is_banned in step with whether an active account ban exists. */
  private async syncIsBanned(userId: string) {
    const now = new Date();
    const active = await this.prisma.ban.count({
      where: { userId, scope: 'ACCOUNT', liftedAt: null, AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }] },
    });
    await this.prisma.user.update({ where: { id: userId }, data: { isBanned: active > 0 } });
  }
}
