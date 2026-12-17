import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min, IsIn } from 'class-validator';
import { UserAuthGuard } from '../../common/auth.guards';
import { RoomsService } from './rooms.service';

class CreateRoomDto {
  @IsString() @MaxLength(60) title!: string;
  @IsOptional() @IsIn([8, 10, 12, 16]) seatCount?: number;
  @IsOptional() @IsString() categoryId?: string;
  @IsOptional() @IsString() password?: string;
}

class SeatPatchDto {
  @IsOptional() @IsBoolean() isLocked?: boolean;
  @IsOptional() @IsBoolean() isMuted?: boolean;
}

class TakeSeatDto {
  @IsInt() @Min(0) @Max(15) seatIndex!: number;
}

@UseGuards(UserAuthGuard)
@Controller('api/rooms')
export class RoomsController {
  constructor(private rooms: RoomsService) {}

  @Post() create(@Req() req: any, @Body() b: CreateRoomDto) {
    return this.rooms.create(req.user.sub, b);
  }

  @Get() list(@Query('categoryId') categoryId?: string, @Query('tabId') tabId?: string) {
    return this.rooms.list(categoryId, tabId);
  }

  @Get(':id') get(@Param('id') id: string) {
    return this.rooms.get(id);
  }

  @Post(':id/seats/take') take(@Req() req: any, @Param('id') id: string, @Body() b: TakeSeatDto) {
    return this.rooms.takeSeat(id, req.user.sub, b.seatIndex);
  }

  @Post(':id/seats/leave') leave(@Req() req: any, @Param('id') id: string) {
    return this.rooms.leaveSeat(id, req.user.sub);
  }

  @Post(':id/seats/:index')
  patch(@Req() req: any, @Param('id') id: string, @Param('index', ParseIntPipe) index: number, @Body() b: SeatPatchDto) {
    return this.rooms.updateSeat(id, req.user.sub, index, b);
  }
}
