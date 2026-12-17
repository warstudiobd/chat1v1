import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { activeBan, banMessage } from './bans';
import { AdminRoleName, JwtUserPayload, ROLES_KEY } from './roles';

export const Roles = (...roles: AdminRoleName[]) => SetMetadata(ROLES_KEY, roles);

function bearer(req: any): string {
  const h: string | undefined = req.headers?.authorization;
  if (!h || !h.startsWith('Bearer ')) throw new UnauthorizedException('Missing bearer token');
  return h.slice(7);
}

export function verifyUser(jwt: JwtService, token: string): JwtUserPayload {
  let payload: JwtUserPayload;
  try {
    payload = jwt.verify<JwtUserPayload>(token, { secret: process.env.JWT_SECRET });
  } catch {
    throw new UnauthorizedException('Invalid token');
  }
  if (payload.kind !== 'user') throw new ForbiddenException('User token required');
  return payload;
}

/** App users: valid user token, and not under an active account or device ban. */
@Injectable()
export class UserAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private prisma: PrismaService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const payload = verifyUser(this.jwt, bearer(req));
    const deviceId = req.headers?.['x-device-id'] as string | undefined;
    const ban = await activeBan(this.prisma, payload.sub, deviceId);
    if (ban) throw new ForbiddenException(banMessage(ban));
    req.user = payload;
    req.deviceId = deviceId;
    return true;
  }
}

/** Admin staff: kind must be 'admin' and the role must be allowed by @Roles(). MAIN_ADMIN always passes. */
@Injectable()
export class AdminAuthGuard implements CanActivate {
  constructor(private jwt: JwtService, private reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest();
    let payload: JwtUserPayload;
    try {
      payload = this.jwt.verify<JwtUserPayload>(bearer(req), { secret: process.env.ADMIN_JWT_SECRET });
    } catch {
      throw new UnauthorizedException('Invalid admin token');
    }
    if (payload.kind !== 'admin') throw new ForbiddenException('Admin token required');
    const allowed = this.reflector.get<AdminRoleName[]>(ROLES_KEY, ctx.getHandler()) ?? [];
    if (allowed.length && payload.role !== 'MAIN_ADMIN' && !allowed.includes(payload.role!)) {
      throw new ForbiddenException('Insufficient role');
    }
    req.user = payload;
    return true;
  }
}
