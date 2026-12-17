import { Prisma } from '@prisma/client';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RoomGateway } from '../../gateways/room.gateway';

const ALLOWED_SEATS = [8, 10, 12, 16];

@Injectable()
export class RoomsService {
  constructor(private prisma: PrismaService, private gateway: RoomGateway) {}

  async create(ownerId: string, b: { title: string; seatCount?: number; categoryId?: string; password?: string }) {
    const seatCount = b.seatCount ?? 8;
    if (!ALLOWED_SEATS.includes(seatCount)) throw new BadRequestException('seatCount must be 8, 10, 12, or 16');
    const room = await this.prisma.room.create({
      data: {
        ownerId,
        title: b.title,
        seatCount,
        categoryId: b.categoryId ?? null,
        password: b.password ?? null,
        isLive: true,
        seats: {
          createMany: { data: Array.from({ length: seatCount }, (_, i) => ({ seatIndex: i })) },
        },
      },
      include: { seats: { orderBy: { seatIndex: 'asc' } } },
    });
    return room;
  }

  /** Live rooms. `categoryId` = one sub-tab; `tabId` = every sub-tab under a home tab. */
  list(categoryId?: string, tabId?: string) {
    const where: Prisma.RoomWhereInput = { isLive: true };
    if (categoryId) where.categoryId = categoryId;
    else if (tabId) where.category = { parentId: tabId };
    return this.prisma.room
      .findMany({
        where,
        orderBy: { viewerCount: 'desc' },
        take: 50,
        include: {
          category: true,
          owner: { select: { id: true, uid: true, username: true, avatarUrl: true } },
          seats: { where: { userId: { not: null } }, select: { seatIndex: true } },
        },
      })
      .then((rows) => rows.map(({ seats, ...room }) => ({ ...room, occupiedSeats: seats })));
  }

  async get(roomId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      include: {
        seats: { orderBy: { seatIndex: 'asc' }, include: { user: { select: { id: true, username: true, avatarUrl: true } } } },
        owner: { select: { id: true, uid: true, username: true, avatarUrl: true } },
      },
    });
    if (!room) throw new NotFoundException('Room not found');
    return room;
  }

  /** Take an empty, unlocked seat. A user can hold at most one seat per room. */
  async takeSeat(roomId: string, userId: string, seatIndex: number) {
    const seats = await this.prisma.$transaction(async (tx) => {
      const room = await tx.room.findUnique({ where: { id: roomId } });
      if (!room || !room.isLive) throw new NotFoundException('Room not found');
      if (room.isLocked) throw new ForbiddenException('Room is locked');
      if (seatIndex < 0 || seatIndex >= room.seatCount) throw new BadRequestException('Seat out of range');

      const already = await tx.roomSeat.findFirst({ where: { roomId, userId } });
      if (already) throw new BadRequestException('You already hold a seat');

      // Atomic claim: only succeeds if the seat is still empty and not locked.
      const claimed = await tx.roomSeat.updateMany({
        where: { roomId, seatIndex, userId: null, isLocked: false },
        data: { userId },
      });
      if (claimed.count === 0) throw new BadRequestException('Seat is taken or locked');
      return tx.roomSeat.findMany({ where: { roomId }, orderBy: { seatIndex: 'asc' } });
    });
    this.gateway.emitSeatUpdate(roomId, seats);
    return seats;
  }

  async leaveSeat(roomId: string, userId: string) {
    await this.prisma.roomSeat.updateMany({ where: { roomId, userId }, data: { userId: null, isMuted: false } });
    const seats = await this.prisma.roomSeat.findMany({ where: { roomId }, orderBy: { seatIndex: 'asc' } });
    this.gateway.emitSeatUpdate(roomId, seats);
    return seats;
  }

  /** Host-only: lock, unlock, or mute a seat. */
  async updateSeat(roomId: string, actorId: string, seatIndex: number, patch: { isLocked?: boolean; isMuted?: boolean }) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found');
    if (room.ownerId !== actorId) throw new ForbiddenException('Only the room owner can change seats');
    await this.prisma.roomSeat.update({
      where: { roomId_seatIndex: { roomId, seatIndex } },
      data: patch,
    });
    const seats = await this.prisma.roomSeat.findMany({ where: { roomId }, orderBy: { seatIndex: 'asc' } });
    this.gateway.emitSeatUpdate(roomId, seats);
    return seats;
  }
}
