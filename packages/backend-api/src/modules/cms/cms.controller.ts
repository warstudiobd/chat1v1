import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { CmsSection } from '@prisma/client';
import { IsArray, IsBoolean, IsEnum, IsInt, IsOptional, IsString, IsUUID } from 'class-validator';
import { AdminAuthGuard, Roles } from '../../common/auth.guards';
import { PrismaService } from '../../prisma/prisma.service';

class CmsCreateDto {
  @IsEnum(CmsSection) section!: CmsSection;
  @IsString() title!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsUUID() parentId?: string;
  @IsOptional() @IsString() iconUrl?: string;
  @IsOptional() @IsInt() sortOrder?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() metadata?: Record<string, unknown>;
}

class CmsUpdateDto {
  @IsOptional() @IsString() title?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsUUID() parentId?: string | null;
  @IsOptional() @IsString() iconUrl?: string;
  @IsOptional() @IsInt() sortOrder?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() metadata?: Record<string, unknown>;
}

class ReorderDto {
  @IsEnum(CmsSection) section!: CmsSection;
  @IsArray() @IsUUID('all', { each: true }) ids!: string[];
}

@Controller()
export class CmsController {
  constructor(private prisma: PrismaService) {}

  /** Public: every active tab, category, and banner, grouped by section. Sub-tabs carry parentId. */
  @Get('api/cms/config')
  async publicConfig(@Query('section') section?: CmsSection) {
    const rows = await this.prisma.dynamicConfig.findMany({
      where: { isActive: true, ...(section ? { section } : {}) },
      orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
    });
    const grouped: Record<string, typeof rows> = {};
    for (const r of rows) (grouped[r.section] ??= []).push(r);
    return grouped;
  }

  /** Admin: list every row including hidden ones. */
  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Get('api/admin/cms')
  list(@Query('section') section?: CmsSection) {
    return this.prisma.dynamicConfig.findMany({
      where: section ? { section } : {},
      orderBy: [{ section: 'asc' }, { sortOrder: 'asc' }],
    });
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Post('api/admin/cms')
  create(@Body() b: CmsCreateDto) {
    return this.prisma.dynamicConfig.create({ data: { ...b, metadata: (b.metadata ?? {}) as any } });
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Patch('api/admin/cms/:id')
  update(@Param('id') id: string, @Body() b: CmsUpdateDto) {
    return this.prisma.dynamicConfig.update({ where: { id }, data: { ...b, metadata: b.metadata as any } });
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Delete('api/admin/cms/:id')
  remove(@Param('id') id: string) {
    return this.prisma.dynamicConfig.delete({ where: { id } });
  }

  /** Drag-and-drop reorder: ids are in the new order. */
  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Post('api/admin/cms/reorder')
  async reorder(@Body() b: ReorderDto) {
    await this.prisma.$transaction(
      b.ids.map((id, i) =>
        this.prisma.dynamicConfig.updateMany({ where: { id, section: b.section }, data: { sortOrder: i } }),
      ),
    );
    return { ok: true, count: b.ids.length };
  }
}
