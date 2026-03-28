import { Injectable, UnauthorizedException } from '@nestjs/common';
import { GetUserByIdService } from '@modules/user/application/get-user-by-id.service';
import { JwtPayload } from '../domain/auth.interface';

@Injectable()
export class AuthReadService {
  constructor(private readonly getUserByIdService: GetUserByIdService) {}

  async validateJwtPayload(payload: JwtPayload) {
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
