import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ValidateJwtPayloadService } from '../application/validate-jwt-payload.service';
import { JwtPayload, AuthContext } from '../domain/auth.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly validateJwtPayloadService: ValidateJwtPayloadService) {
    const jwtSecret = process.env.JWT_SECRET || 'ayg-sales-jwt-secret-key-2026-super-secret';
    console.log('[JwtStrategy] Initializing with secret:', jwtSecret.substring(0, 20) + '...');
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: jwtSecret,
    });
  }

  /**
   * Validates JWT token and returns auth context
   */
  async validate(payload: JwtPayload): Promise<AuthContext> {
    // Validate user still exists
    await this.validateJwtPayloadService.execute(payload);

    return {
      userId: payload.sub,
      userName: payload.userName,
      email: payload.email,
      role: payload.role,
    };
  }
}
