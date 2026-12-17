import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { CmsModule } from './modules/cms/cms.module';
import { GatewayModule } from './gateways/gateway.module';
import { RoomsModule } from './modules/rooms/rooms.module';
import { GiftsModule } from './modules/gifts/gifts.module';
import { StoreModule } from './modules/store/store.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { UploadsModule } from './modules/uploads/uploads.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { PaymentsModule } from './modules/payments/payments.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    CmsModule,
    GatewayModule,
    RoomsModule,
    GiftsModule,
    StoreModule,
    ModerationModule,
    UploadsModule,
    CatalogModule,
    PaymentsModule,
  ],
})
export class AppModule {}
