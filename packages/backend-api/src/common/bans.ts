import { PrismaService } from '../prisma/prisma.service';

/**
 * Returns the active ban that applies to this user/device, or null.
 * A ban is active when it is not lifted and either has no expiry or the expiry is in the future.
 * Account bans match by userId; device bans match by the device ID the client sends.
 */
export async function activeBan(prisma: PrismaService, userId: string | null, deviceId?: string | null) {
  const now = new Date();
  const or: any[] = [];
  if (userId) or.push({ scope: 'ACCOUNT', userId });
  if (deviceId) or.push({ scope: 'DEVICE', deviceId });
  if (or.length === 0) return null;
  return prisma.ban.findFirst({
    where: {
      liftedAt: null,
      OR: or,
      AND: [{ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }],
    },
    orderBy: { createdAt: 'desc' },
  });
}

export function banMessage(ban: { expiresAt: Date | null; reason: string; scope: string }) {
  const until = ban.expiresAt ? ` until ${ban.expiresAt.toISOString()}` : ' permanently';
  return `${ban.scope === 'DEVICE' ? 'This device is' : 'Your account is'} banned${until}. Reason: ${ban.reason}`;
}
