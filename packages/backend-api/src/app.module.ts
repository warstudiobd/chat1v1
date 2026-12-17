import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CmsModule } from './modules/cms/cms.module';
import { GatewayModule } from './gateways/gateway.module';
import { RoomsModule } from './modules/rooms/rooms.module';
import { GiftsModule } from './modules/gifts/gifts.module';
import { StoreModule } from './modules/store/store.module';

@Module({
  imports: [PrismaModule, AuthModule, CmsModule, GatewayModule, RoomsModule, GiftsModule, StoreModule],
})
export class AppModule {}
