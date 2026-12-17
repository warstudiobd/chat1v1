import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsString } from 'class-validator';
import { UserAuthGuard } from '../../common/auth.guards';
import { StoreService } from './store.service';

class BuyDto {
  @IsString() itemId!: string;
}

@UseGuards(UserAuthGuard)
@Controller('api/store')
export class StoreController {
  constructor(private store: StoreService) {}

  @Get('items')
  catalog(@Query('categoryId') categoryId?: string) {
    return this.store.catalog(categoryId);
  }

  @Post('buy')
  buy(@Req() req: any, @Body() b: BuyDto) {
    return this.store.buy(req.user.sub, b.itemId);
  }

  @Get('bag')
  bag(@Req() req: any) {
    return this.store.bag(req.user.sub);
  }

  @Post('bag/:inventoryId/equip')
  equip(@Req() req: any, @Param('inventoryId') inventoryId: string) {
    return this.store.equip(req.user.sub, inventoryId);
  }
}
