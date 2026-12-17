import { detectAnimationType } from '../../common/animation';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RoomGateway } from '../../gateways/room.gateway';

/** Combo sizes the app offers: x1, x10, x66, x99. */
const ALLOWED_COMBOS = [1, 10, 66, 99];

@Injectable()
export class GiftsService {
  constructor(private prisma: PrismaService, private gateway: RoomGateway) {}

  list(categoryId?: string) {
    return this.prisma.gift.findMany({
      where: { isActive: true, ...(categoryId ? { categoryId } : {}) },
      orderBy: { coinCost: 'asc' },
    });
  }

  /**
   * Atomic gift send: debit sender coins, credit receiver diamonds, write the ledger row,
   * all in one DB transaction. The debit is a conditional update, so a double-tap or
   * concurrent send cannot overdraw the balance.
   */
  async send(senderId: string, b: { giftId: string; receiverId: string; roomId?: string; quantity: number }) {
    if (!ALLOWED_COMBOS.includes(b.quantity)) throw new BadRequestException('quantity must be 1, 10, 66, or 99');
    if (senderId === b.receiverId) throw new BadRequestException('Cannot send a gift to yourself');

    const result = await this.prisma.$transaction(async (tx) => {
      const gift = await tx.gift.findUnique({ where: { id: b.giftId } });
      if (!gift || !gift.isActive) throw new NotFoundException('Gift not found');
      const receiver = await tx.user.findUnique({ where: { id: b.receiverId } });
      if (!receiver) throw new NotFoundException('Receiver not found');

      const coinCost = BigInt(gift.coinCost) * BigInt(b.quantity);
      const diamonds = BigInt(gift.diamondValue) * BigInt(b.quantity);

      const debited = await tx.user.updateMany({
        where: { id: senderId, coinBalance: { gte: coinCost } },
        data: { coinBalance: { decrement: coinCost } },
      });
      if (debited.count === 0) throw new BadRequestException('Not enough coins');

      await tx.user.update({
        where: { id: b.receiverId },
        data: { diamondBalance: { increment: diamonds } },
      });

      const ledger = await tx.transaction.create({
        data: {
          senderId,
          receiverId: b.receiverId,
          roomId: b.roomId ?? null,
          txType: 'GIFT',
          coinsAmount: coinCost,
          diamondsAmount: diamonds,
        },
      });
      return { gift, ledgerId: ledger.id, coinCost, diamonds };
    });

    const payload = {
      giftId: b.giftId,
      giftName: result.gift.name,
      animationUrl: result.gift.animationUrl,
      quantity: b.quantity,
      senderId,
      receiverId: b.receiverId,
      coinsSpent: result.coinCost.toString(),
      diamondsCredited: result.diamonds.toString(),
      isLucky: result.gift.isLucky,
      ledgerId: result.ledgerId,
    };
    if (b.roomId) {
      this.gateway.emitGift(b.roomId, payload);
      this.gateway.emitGiftAnimation(b.roomId, {
        url: result.gift.animationUrl,
        animationType: detectAnimationType(result.gift.animationUrl, result.gift.animationType),
        senderId,
        receiverId: b.receiverId,
        giftName: result.gift.name,
        combo: b.quantity,
      });
    }
    return payload;
  }
}
