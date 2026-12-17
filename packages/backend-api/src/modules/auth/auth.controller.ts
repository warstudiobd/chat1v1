import { Body, Controller, Get, Headers, Post, Req, UseGuards } from '@nestjs/common';
import { IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { UserAuthGuard } from '../../common/auth.guards';
import { PrismaService } from '../../prisma/prisma.service';

class RegisterDto {
  @IsString() @MinLength(3) username!: string;
  @IsString() @MinLength(8) password!: string;
  @IsOptional() @IsEmail() email?: string;
}

class LoginDto {
  @IsString() username!: string;
  @IsString() password!: string;
}

@Controller('api/auth')
export class AuthController {
  constructor(private auth: AuthService, private prisma: PrismaService) {}

  @Post('register')
  register(@Body() b: RegisterDto, @Headers('x-device-id') deviceId?: string) {
    return this.auth.register(b.username, b.password, b.email, deviceId);
  }

  @Post('login')
  login(@Body() b: LoginDto, @Headers('x-device-id') deviceId?: string) {
    return this.auth.login(b.username, b.password, deviceId);
  }

  @Post('guest')
  guest(@Headers('x-device-id') deviceId?: string) {
    return this.auth.guest(deviceId);
  }

  @Post('admin/login')
  adminLogin(@Body() b: LoginDto) {
    return this.auth.adminLogin(b.username, b.password);
  }

  @UseGuards(UserAuthGuard)
  @Get('me')
  async me(@Req() req: any) {
    const u = await this.prisma.user.findUniqueOrThrow({ where: { id: req.user.sub } });
    return this.auth.publicUser(u);
  }
}
