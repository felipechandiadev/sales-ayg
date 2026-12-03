import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { LoginService } from './application/login.service';
import { ChangePasswordService } from './application/change-password.service';
import { ValidateJwtPayloadService } from './application/validate-jwt-payload.service';
import { AuthReadService } from './application/auth-read.service';
import { RefreshTokenService, DEFAULT_ACCESS_TTL } from './application/refresh-token.service';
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
 */
@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => {
        const jwtSecret = configService.get<string>('JWT_SECRET') || process.env.JWT_SECRET;
        if (!jwtSecret) {
          throw new Error('JWT_SECRET is not configured');
        }
        return {
          secret: jwtSecret,
          signOptions: { expiresIn: (configService.get<string>('JWT_ACCESS_TTL') || DEFAULT_ACCESS_TTL) as `${number}${'s' | 'm' | 'h' | 'd'}` },
        };
      },
      inject: [ConfigService],
    }),
    UserModule,
  ],
  providers: [
    LoginService,
    ChangePasswordService,
    ValidateJwtPayloadService,
    AuthReadService,
    RefreshTokenService,
    JwtStrategy,
  ],
  controllers: [AuthController],
  exports: [LoginService, ChangePasswordService, ValidateJwtPayloadService, RefreshTokenService],
})
export class AuthModule {}
