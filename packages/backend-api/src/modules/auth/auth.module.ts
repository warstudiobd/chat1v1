import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AdminAuthGuard, UserAuthGuard } from '../../common/auth.guards';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Global()
@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController],
  providers: [AuthService, UserAuthGuard, AdminAuthGuard],
  exports: [AuthService, UserAuthGuard, AdminAuthGuard, JwtModule],
})
export class AuthModule {}
