import { BadRequestException, ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomInt } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';
import { activeBan, banMessage } from '../../common/bans';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}

  /** Unique 8-digit display UID. */
  private async newUid(): Promise<string> {
    for (let i = 0; i < 10; i++) {
      const uid = String(randomInt(10_000_000, 100_000_000));
      if (!(await this.prisma.user.findUnique({ where: { uid } }))) return uid;
    }
    throw new Error('Could not allocate UID');
  }

  private userToken(userId: string) {
    return this.jwt.sign({ sub: userId, kind: 'user' }, { secret: process.env.JWT_SECRET, expiresIn: '30d' });
  }

  /** Refuses sign-in when the account or the device is under an active ban. */
  private async assertNotBanned(userId: string | null, deviceId?: string) {
    const ban = await activeBan(this.prisma, userId, deviceId);
    if (ban) throw new ForbiddenException(banMessage(ban));
  }

  async register(username: string, password: string, email?: string, deviceId?: string) {
    await this.assertNotBanned(null, deviceId);
    if (password.length < 8) throw new BadRequestException('Password must be at least 8 characters');
    if (await this.prisma.user.findUnique({ where: { username } })) throw new ConflictException('Username taken');
    const user = await this.prisma.user.create({
      data: {
        uid: await this.newUid(),
        username,
        phoneEmail: email ?? null,
        passwordHash: await bcrypt.hash(password, 12),
        lastDeviceId: deviceId ?? null,
      },
    });
    return { token: this.userToken(user.id), user: this.publicUser(user) };
  }

  async login(username: string, password: string, deviceId?: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    await this.assertNotBanned(user.id, deviceId);
    if (deviceId) await this.prisma.user.update({ where: { id: user.id }, data: { lastDeviceId: deviceId } });
    return { token: this.userToken(user.id), user: this.publicUser(user) };
  }

  /** Quick guest login: creates a throwaway account. */
  async guest(deviceId?: string) {
    await this.assertNotBanned(null, deviceId);
    const user = await this.prisma.user.create({
      data: {
        uid: await this.newUid(),
        username: `guest_${randomInt(100_000, 1_000_000)}`,
        lastDeviceId: deviceId ?? null,
      },
    });
    return { token: this.userToken(user.id), user: this.publicUser(user) };
  }

  async adminLogin(username: string, password: string) {
    const acc = await this.prisma.adminAccount.findUnique({ where: { username } });
    if (!acc || acc.status !== 'ACTIVE' || !(await bcrypt.compare(password, acc.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const token = this.jwt.sign(
      { sub: acc.id, kind: 'admin', role: acc.role },
      { secret: process.env.ADMIN_JWT_SECRET, expiresIn: '12h' },
    );
    return { token, role: acc.role, username: acc.username };
  }

  publicUser(u: any) {
    return {
      id: u.id,
      uid: u.uid,
      username: u.username,
      avatarUrl: u.avatarUrl,
      coinBalance: u.coinBalance.toString(),
      diamondBalance: u.diamondBalance.toString(),
      wealthLevel: u.wealthLevel,
      charmLevel: u.charmLevel,
      vipTier: u.vipTier,
      svipTier: u.svipTier,
    };
  }
}
