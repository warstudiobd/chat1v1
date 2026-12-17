import { Body, Controller, Get, Headers, Param, Post, Req, UseGuards, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { IsString, MaxLength } from 'class-validator';
import { UserAuthGuard } from '../../common/auth.guards';
import { getPaymentProvider } from './providers';
import { PaymentsService } from './payments.service';

class CreateOrderDto {
  @IsString() @MaxLength(40) packId!: string;
}

@Controller('api/payments')
export class PaymentsController {
  constructor(private payments: PaymentsService) {}

  @UseGuards(UserAuthGuard)
  @Get('coin-packs')
  packs() {
    return this.payments.packs();
  }

  @UseGuards(UserAuthGuard)
  @Get('orders')
  orders(@Req() req: any) {
    return this.payments.myOrders(req.user.sub);
  }

  @UseGuards(UserAuthGuard)
  @Post('orders')
  create(@Req() req: any, @Body() b: CreateOrderDto) {
    const appUrl = (process.env.APP_PUBLIC_URL ?? '').replace(/\/$/, '');
    return this.payments.createOrder(req.user.sub, b.packId, appUrl);
  }

  /** Provider callback. No user auth; the provider's signature is checked instead. */
  @Post('webhook/:provider')
  async webhook(
    @Param('provider') name: string,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Req() req: any,
  ) {
    const provider = getPaymentProvider();
    if (!provider) throw new ServiceUnavailableException('Payments not configured');
    if (provider.name !== name) throw new NotFoundException();
    return this.payments.handleWebhook(provider, headers, req.rawBody ?? Buffer.alloc(0));
  }
}
