import { BadRequestException, ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomInt } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';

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

  async register(username: string, password: string, email?: string) {
    if (password.length < 8) throw new BadRequestException('Password must be at least 8 characters');
    if (await this.prisma.user.findUnique({ where: { username } })) throw new ConflictException('Username taken');
    const user = await this.prisma.user.create({
      data: {
        uid: await this.newUid(),
        username,
        phoneEmail: email ?? null,
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
    return { token: this.userToken(user.id), user: this.publicUser(user) };
  }

  async login(username: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { username } });
    if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (user.isBanned) throw new UnauthorizedException('Account banned');
    return { token: this.userToken(user.id), user: this.publicUser(user) };
  }

  /** Quick guest login: creates a throwaway account. */
  async guest() {
    const user = await this.prisma.user.create({
      data: { uid: await this.newUid(), username: `guest_${randomInt(100_000, 1_000_000)}` },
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
