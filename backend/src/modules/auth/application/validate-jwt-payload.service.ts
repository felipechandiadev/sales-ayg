import { Injectable, UnauthorizedException } from '@nestjs/common';
import { GetUserByIdService } from '@modules/user/application/get-user-by-id.service';
import { JwtPayload } from '../domain/auth.interface';

/**
 * ValidateJwtPayloadService
 *
 * Use case: Validate JWT payload and retrieve associated user.
 * Used by JWT strategy for guard validation.
 *
 * @implements execute
 */
@Injectable()
export class ValidateJwtPayloadService {
  constructor(private readonly getUserByIdService: GetUserByIdService) {}

  async execute(payload: JwtPayload) {
    try {
      const user = await this.getUserByIdService.execute(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }
      return user;
    } catch (error: any) {
      throw new UnauthorizedException('User not found');
    }
  }
}
