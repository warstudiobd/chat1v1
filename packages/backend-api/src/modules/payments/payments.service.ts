import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { COIN_PACKS } from './pricing';
import { getPaymentProvider, PaymentProvider } from './providers';

@Injectable()
export class PaymentsService {
  constructor(private prisma: PrismaService) {}

  packs() {
    return COIN_PACKS.map((p) => ({ id: p.id, usdCents: p.usdCents, coins: p.coins }));
  }

  /** Creates a pending order and returns the provider checkout URL. */
  async createOrder(userId: string, packId: string, appUrl: string) {
    const pack = COIN_PACKS.find((p) => p.id === packId);
    if (!pack) throw new BadRequestException('Unknown coin pack');
    const provider = getPaymentProvider();
    if (!provider) throw new ServiceUnavailableException('Coin purchases are not enabled yet');

    const order = await this.prisma.coinOrder.create({
      data: {
        userId,
        packId: pack.id,
        usdCents: pack.usdCents,
        coins: BigInt(pack.coins),
        provider: provider.name,
      },
    });
    const checkout = await provider.createCheckout({
      orderId: order.id,
      userId,
      usdCents: pack.usdCents,
      description: `${pack.coins} coins`,
      successUrl: `${appUrl}/shop?paid=1`,
      cancelUrl: `${appUrl}/shop?paid=0`,
    });
    await this.prisma.coinOrder.update({ where: { id: order.id }, data: { providerRef: checkout.providerRef } });
    return { orderId: order.id, checkoutUrl: checkout.checkoutUrl };
  }

  myOrders(userId: string) {
    return this.prisma.coinOrder.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: { id: true, packId: true, usdCents: true, coins: true, status: true, createdAt: true, paidAt: true },
    });
  }

  /** Verifies the webhook with the provider, then records the outcome. Safe to retry. */
  async handleWebhook(provider: PaymentProvider, headers: Record<string, string | string[] | undefined>, rawBody: Buffer) {
    const event = provider.parseWebhook(headers, rawBody);
    if (!event) throw new BadRequestException('Invalid webhook signature');
    return event.outcome === 'PAID'
      ? this.markPaid(event.providerRef)
      : this.markFailed(event.providerRef);
  }

  /** Credits coins once. A second webhook for the same order does nothing. */
  async markPaid(providerRef: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.coinOrder.findUnique({ where: { providerRef } });
      if (!order) throw new NotFoundException('Order not found');
      const claimed = await tx.coinOrder.updateMany({
        where: { id: order.id, status: 'PENDING' },
        data: { status: 'PAID', paidAt: new Date() },
      });
      if (claimed.count === 0) return { orderId: order.id, status: order.status, credited: false };

      await tx.user.update({ where: { id: order.userId }, data: { coinBalance: { increment: order.coins } } });
      await tx.transaction.create({
        data: { receiverId: order.userId, txType: 'COIN_TOPUP', coinsAmount: order.coins },
      });
      return { orderId: order.id, status: 'PAID', credited: true };
    });
  }

  async markFailed(providerRef: string) {
    const res = await this.prisma.coinOrder.updateMany({
      where: { providerRef, status: 'PENDING' },
      data: { status: 'FAILED' },
    });
    return { providerRef, status: res.count ? 'FAILED' : 'UNCHANGED' };
  }
}
