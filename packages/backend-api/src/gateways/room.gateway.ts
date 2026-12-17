import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';
import { verifyUser } from '../common/auth.guards';
import { activeBan } from '../common/bans';
import { detectAnimationType } from '../common/animation';

/**
 * Realtime room events. Clients connect to namespace /rooms with handshake auth { token }.
 * Seat take/leave and gift broadcasts go through RoomsService / GiftsService, which call the
 * broadcast helpers here, so the REST path and the socket path stay consistent.
 */
@Injectable()
@WebSocketGateway({ namespace: '/rooms', cors: { origin: process.env.CORS_ORIGINS?.split(',') ?? '*' } })
export class RoomGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;

  constructor(private jwt: JwtService, private prisma: PrismaService) {}

  async handleConnection(client: Socket) {
    try {
      const token = (client.handshake.auth as any)?.token as string | undefined;
      if (!token) throw new Error('no token');
      const user = verifyUser(this.jwt, token);
      const deviceId = (client.handshake.auth as any)?.deviceId as string | undefined;
      if (await activeBan(this.prisma, user.sub, deviceId)) throw new Error('banned');
      client.data.user = user;
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('room:join')
  async join(@ConnectedSocket() client: Socket, @MessageBody() body: { roomId: string }) {
    const room = await this.prisma.room.findUnique({ where: { id: body.roomId } });
    if (!room) return { ok: false, error: 'Room not found' };
    client.join(this.channel(room.id));
    const count = this.server.sockets.adapter.rooms.get(this.channel(room.id))?.size ?? 0;
    await this.prisma.room.update({ where: { id: room.id }, data: { viewerCount: count } });
    this.server.to(this.channel(room.id)).emit('room:viewers', { roomId: room.id, count });
    await this.announceEntry(room.id, client.data.user?.sub);
    return { ok: true };
  }

  @SubscribeMessage('room:leave')
  leave(@ConnectedSocket() client: Socket, @MessageBody() body: { roomId: string }) {
    client.leave(this.channel(body.roomId));
    return { ok: true };
  }

  @SubscribeMessage('room:chat')
  chat(@ConnectedSocket() client: Socket, @MessageBody() body: { roomId: string; text: string }) {
    const user = client.data.user;
    const text = (body.text ?? '').trim().slice(0, 300);
    if (!text) return { ok: false, error: 'Empty message' };
    this.server.to(this.channel(body.roomId)).emit('room:chat', {
      roomId: body.roomId,
      userId: user.sub,
      text,
      at: Date.now(),
    });
    return { ok: true };
  }

  /**
   * Plays an entry effect when a VIP/SVIP user joins, or when they have an equipped
   * ENTRY_EFFECT item. Only sent to users who have something to show.
   */
  async announceEntry(roomId: string, userId?: string) {
    if (!userId) return;
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, username: true, vipTier: true, svipTier: true },
    });
    if (!user) return;
    const equipped = await this.prisma.userInventory.findFirst({
      where: {
        userId,
        isEquipped: true,
        item: { itemType: 'ENTRY_EFFECT' },
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      include: { item: true },
    });
    const isVip = user.vipTier > 0 || user.svipTier > 0;
    if (!isVip && !equipped) return;
    const url = equipped?.item.animationUrl ?? null;
    this.server.to(this.channel(roomId)).emit('room:play_animation', {
      kind: 'ENTRY',
      roomId,
      userId: user.id,
      username: user.username,
      vipTier: user.vipTier,
      svipTier: user.svipTier,
      url,
      animationType: detectAnimationType(url, equipped?.item.animationType),
    });
  }

  // Helpers used by services
  channel(roomId: string) {
    return `room:${roomId}`;
  }
  emitSeatUpdate(roomId: string, seats: unknown) {
    this.server.to(this.channel(roomId)).emit('seat:update', { roomId, seats });
  }
  emitGift(roomId: string, payload: unknown) {
    this.server.to(this.channel(roomId)).emit('gift:sent', payload);
  }
  /** Gift animation. Sent with the gift payload so clients can queue it. */
  emitGiftAnimation(roomId: string, payload: { url: string | null; animationType: string | null; senderId: string; receiverId: string; giftName: string; combo: number }) {
    this.server.to(this.channel(roomId)).emit('room:play_animation', { kind: 'GIFT', roomId, ...payload });
  }
  emitEntry(roomId: string, payload: unknown) {
    this.server.to(this.channel(roomId)).emit('entry:effect', payload);
  }
}
