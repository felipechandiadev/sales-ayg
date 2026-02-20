import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthService } from '../application/auth.service';
import { JwtPayload, AuthContext } from '../domain/auth.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    });
  }

  /**
   * Validates JWT token and returns auth context
   */
  async validate(payload: JwtPayload): Promise<AuthContext> {
    // Validate user still exists
    await this.authService.validateJwtPayload(payload);

    return {
      userId: payload.sub,
      userName: payload.userName,
      email: payload.email,
      role: payload.role,
    };
  }
}
