import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { AdminAuthGuard, Roles, UserAuthGuard } from '../../common/auth.guards';
import { ModerationService, ReportAction } from './moderation.service';

class ReportDto {
  @IsUUID() targetUserId!: string;
  @IsOptional() @IsUUID() roomId?: string;
  @IsString() @MaxLength(80) reason!: string;
  @IsOptional() @IsString() @MaxLength(1000) details?: string;
}

class ActionDto {
  @IsIn(['DISMISS', 'BAN_ACCOUNT', 'BAN_DEVICE']) action!: ReportAction;
  @IsOptional() @IsInt() @Min(1) @Max(8760) durationHours?: number | null;
  @IsOptional() @IsString() @MaxLength(200) reason?: string;
}

class BanDto {
  @IsIn(['ACCOUNT', 'DEVICE']) scope!: 'ACCOUNT' | 'DEVICE';
  @IsOptional() @IsUUID() userId?: string;
  @IsOptional() @IsString() deviceId?: string;
  @IsOptional() @IsInt() @Min(1) @Max(8760) durationHours?: number | null;
  @IsString() @MaxLength(200) reason!: string;
}

@Controller()
export class ModerationController {
  constructor(private mod: ModerationService) {}

  /** Users report other users (any signed-in user). */
  @UseGuards(UserAuthGuard)
  @Post('api/moderation/reports')
  report(@Req() req: any, @Body() b: ReportDto) {
    return this.mod.report(req.user.sub, b);
  }

  /** Official staff and Main Admin review the report queue. */
  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Get('api/admin/moderation/reports')
  list(@Query('status') status?: 'OPEN' | 'ACTIONED' | 'DISMISSED') {
    return this.mod.listReports(status);
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Post('api/admin/moderation/reports/:id/action')
  action(@Req() req: any, @Param('id') id: string, @Body() b: ActionDto) {
    return this.mod.actionReport(req.user.sub, id, b);
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Post('api/admin/moderation/bans')
  ban(@Req() req: any, @Body() b: BanDto) {
    return this.mod.banUser(req.user.sub, b);
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Get('api/admin/moderation/bans')
  bans(@Query('active') active?: string) {
    return this.mod.listBans(active !== 'false');
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Post('api/admin/moderation/bans/:id/lift')
  lift(@Req() req: any, @Param('id') id: string) {
    return this.mod.liftBan(req.user.sub, id);
  }

  @UseGuards(AdminAuthGuard)
  @Roles('OFFICIAL')
  @Post('api/admin/moderation/users/:userId/unban')
  unban(@Req() req: any, @Param('userId') userId: string) {
    return this.mod.unbanUser(req.user.sub, userId);
  }
}
