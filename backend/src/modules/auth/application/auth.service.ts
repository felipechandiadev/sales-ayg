import { Injectable } from '@nestjs/common';
import { AuthReadService } from './auth-read.service';
import { AuthWriteService } from './auth-write.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly read: AuthReadService,
    private readonly write: AuthWriteService,
  ) {}

  login(credentials: any) {
    return this.write.login(credentials);
  }

  validateJwtPayload(payload: any) {
    return this.read.validateJwtPayload(payload);
  }

  changePassword(userId: string, data: any) {
    return this.write.changePassword(userId, data);
  }
}
