import { Module } from '@nestjs/common';
import { GatewayModule } from '../../gateways/gateway.module';
import { GiftsController } from './gifts.controller';
import { GiftsService } from './gifts.service';

@Module({
  imports: [GatewayModule],
  controllers: [GiftsController],
  providers: [GiftsService],
})
export class GiftsModule {}
