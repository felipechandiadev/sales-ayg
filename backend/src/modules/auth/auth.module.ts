import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { LoginService } from './application/login.service';
import { ChangePasswordService } from './application/change-password.service';
import { ValidateJwtPayloadService } from './application/validate-jwt-payload.service';
import { AuthReadService } from './application/auth-read.service';
import { AuthWriteService } from './application/auth-write.service';
import { AuthService } from './application/auth.service';
import { AuthController } from './presentation/auth.controller';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { UserModule } from '../user/user.module';

/**
 * AuthModule
 *
 * Feature module for user authentication and JWT token management.
 * Implements Feature-Based DDD with individual services per use case.
 *
 * Services:
 * - LoginService (Authenticate credentials)
 * - ChangePasswordService (User password change)
 * - ValidateJwtPayloadService (JWT token validation)
 * - AuthReadService (Read operations aggregator)
 * - AuthWriteService (Write operations aggregator)
 * - AuthService (Root aggregator for Auth operations)
 */
@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'ayg-sales-jwt-secret-key-2026-super-secret',
      signOptions: { expiresIn: parseInt(process.env.JWT_EXPIRES_IN || '86400') }, // 24h in seconds
    }),
    UserModule,
  ],
  providers: [
    LoginService,
    ChangePasswordService,
    ValidateJwtPayloadService,
    AuthReadService,
    AuthWriteService,
    AuthService,
    JwtStrategy,
  ],
  controllers: [AuthController],
  exports: [LoginService, ChangePasswordService, ValidateJwtPayloadService, AuthService],
})
export class AuthModule {}
