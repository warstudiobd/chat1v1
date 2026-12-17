import { Body, Controller, Get, NotFoundException, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AnimationType, StoreItemType } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';
import { AdminAuthGuard, Roles } from '../../common/auth.guards';
import { PrismaService } from '../../prisma/prisma.service';

/** Animation and image URLs: remote http(s) links or files from the upload endpoint. */
const MEDIA_URL = /^(https?:\/\/|\/uploads\/)[^\s]+$/;

class GiftDto {
  @IsString() @MaxLength(60) name!: string;
  @IsInt() @Min(0) coinCost!: number;
  @IsInt() @Min(0) diamondValue!: number;
  @IsOptional() @Matches(MEDIA_URL) iconUrl?: string | null;
  @IsOptional() @Matches(MEDIA_URL) animationUrl?: string | null;
  @IsOptional() @IsEnum(AnimationType) animationType?: AnimationType;
  @IsOptional() @IsBoolean() isLucky?: boolean;
  @IsOptional() @IsBoolean() comboEnabled?: boolean;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsUUID() categoryId?: string | null;
}

class StoreItemDto {
  @IsString() @MaxLength(60) name!: string;
  @IsEnum(StoreItemType) itemType!: StoreItemType;
  @IsInt() @Min(0) priceCoins!: number;
  @IsInt() @Min(1) durationDays!: number;
  @IsOptional() @Matches(MEDIA_URL) previewUrl?: string | null;
  @IsOptional() @Matches(MEDIA_URL) animationUrl?: string | null;
  @IsOptional() @IsEnum(AnimationType) animationType?: AnimationType;
  @IsOptional() @IsInt() @Min(1) tier?: number | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsUUID() categoryId?: string | null;
}

/** Admin catalog for gifts and store items. Official and Main Admin can manage both. */
@UseGuards(AdminAuthGuard)
@Roles('OFFICIAL')
@Controller('api/admin/catalog')
export class CatalogController {
  constructor(private prisma: PrismaService) {}

  @Get('gifts')
  listGifts(@Query('includeInactive') includeInactive?: string) {
    return this.prisma.gift.findMany({
      where: includeInactive === 'true' ? {} : undefined,
      orderBy: { coinCost: 'asc' },
    });
  }

  @Post('gifts')
  createGift(@Body() b: GiftDto) {
    return this.prisma.gift.create({ data: b as any });
  }

  @Patch('gifts/:id')
  async updateGift(@Param('id') id: string, @Body() b: Partial<GiftDto>) {
    await this.requireGift(id);
    return this.prisma.gift.update({ where: { id }, data: b as any });
  }

  @Get('store-items')
  listItems(@Query('includeInactive') includeInactive?: string) {
    return this.prisma.storeItem.findMany({
      where: includeInactive === 'true' ? {} : undefined,
      orderBy: [{ itemType: 'asc' }, { tier: 'asc' }, { priceCoins: 'asc' }],
    });
  }

  @Post('store-items')
  createItem(@Body() b: StoreItemDto) {
    return this.prisma.storeItem.create({ data: b as any });
  }

  @Patch('store-items/:id')
  async updateItem(@Param('id') id: string, @Body() b: Partial<StoreItemDto>) {
    const existing = await this.prisma.storeItem.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Store item not found');
    return this.prisma.storeItem.update({ where: { id }, data: b as any });
  }

  private async requireGift(id: string) {
    const gift = await this.prisma.gift.findUnique({ where: { id } });
    if (!gift) throw new NotFoundException('Gift not found');
    return gift;
  }
}
