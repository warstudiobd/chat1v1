import { Body, Controller, Get, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsInt, IsOptional, IsString, IsUUID } from 'class-validator';
import { UserAuthGuard } from '../../common/auth.guards';
import { GiftsService } from './gifts.service';

class SendGiftDto {
  @IsString() giftId!: string;
  @IsUUID() receiverId!: string;
  @IsOptional() @IsUUID() roomId?: string;
  @IsInt() quantity!: number;
}

@UseGuards(UserAuthGuard)
@Controller('api/gifts')
export class GiftsController {
  constructor(private gifts: GiftsService) {}

  @Get()
  list(@Query('categoryId') categoryId?: string) {
    return this.gifts.list(categoryId);
  }

  @Post('send')
  send(@Req() req: any, @Body() b: SendGiftDto) {
    return this.gifts.send(req.user.sub, b);
  }
}
