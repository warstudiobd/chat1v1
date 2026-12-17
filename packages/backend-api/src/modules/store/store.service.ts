import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

/** Item types that can be equipped; only one per type at a time. */
const EQUIPPABLE = ['FRAME', 'ENTRY_EFFECT', 'MIC_WAVE', 'BUBBLE', 'ROOM_THEME'] as const;

@Injectable()
export class StoreService {
  constructor(private prisma: PrismaService) {}

  catalog(categoryId?: string) {
    return this.prisma.storeItem.findMany({
      where: { isActive: true, ...(categoryId ? { categoryId } : {}) },
      orderBy: [{ itemType: 'asc' }, { tier: 'asc' }, { priceCoins: 'asc' }],
    });
  }

  /**
   * Buy an item with coins. Grants inventory with an expiry. VIP/SVIP purchases also set the
   * user's tier, and a purchase at a higher tier replaces a lower one.
   */
  async buy(userId: string, itemId: string) {
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.storeItem.findUnique({ where: { id: itemId } });
      if (!item || !item.isActive) throw new NotFoundException('Item not found');

      const price = BigInt(item.priceCoins);
      const debited = await tx.user.updateMany({
        where: { id: userId, coinBalance: { gte: price } },
        data: { coinBalance: { decrement: price } },
      });
      if (debited.count === 0) throw new BadRequestException('Not enough coins');

      const expiresAt = new Date(Date.now() + item.durationDays * 86_400_000);
      const inv = await tx.userInventory.create({ data: { userId, itemId, expiresAt } });

      if (item.itemType === 'VIP' && item.tier) {
        await tx.user.update({ where: { id: userId }, data: { vipTier: { set: item.tier } } });
      }
      if (item.itemType === 'SVIP' && item.tier) {
        await tx.user.update({ where: { id: userId }, data: { svipTier: { set: item.tier } } });
      }

      await tx.transaction.create({
        data: { senderId: userId, txType: 'STORE_BUY', coinsAmount: price },
      });
      return inv;
    });
  }

  bag(userId: string) {
    return this.prisma.userInventory.findMany({
      where: { userId, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      include: { item: true },
      orderBy: { expiresAt: 'desc' },
    });
  }

  /** Equip one owned, unexpired item. Unequips others of the same type. */
  async equip(userId: string, inventoryId: string) {
    const inv = await this.prisma.userInventory.findFirst({
      where: { id: inventoryId, userId },
      include: { item: true },
    });
    if (!inv) throw new NotFoundException('Item not in bag');
    if (inv.expiresAt && inv.expiresAt <= new Date()) throw new BadRequestException('Item has expired');
    if (!(EQUIPPABLE as readonly string[]).includes(inv.item.itemType)) {
      throw new BadRequestException('This item type cannot be equipped');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.userInventory.updateMany({
        where: { userId, item: { itemType: inv.item.itemType }, isEquipped: true },
        data: { isEquipped: false },
      });
      return tx.userInventory.update({ where: { id: inv.id }, data: { isEquipped: true } });
    });
  }

  /** Cron-style cleanup: unequip anything that has expired. Call from a scheduler. */
  async expireEquipped() {
    return this.prisma.userInventory.updateMany({
      where: { isEquipped: true, expiresAt: { lte: new Date() } },
      data: { isEquipped: false },
    });
  }
}
