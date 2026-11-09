import { Logger, Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ValidateJwtPayloadService } from '../application/validate-jwt-payload.service';
import { JwtPayload, AuthContext } from '../domain/auth.interface';

const logger = new Logger('JwtStrategy');

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly validateJwtPayloadService: ValidateJwtPayloadService) {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET is not configured in environment variables');
    }
    logger.log('[JwtStrategy] Initialized with JWT_SECRET (first 20 chars):', jwtSecret.substring(0, 20) + '...');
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
