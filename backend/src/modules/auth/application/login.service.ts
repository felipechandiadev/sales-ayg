import { Logger, Injectable, UnauthorizedException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User } from '@modules/user/domain/user.entity';
import { hashPassword, verifyPassword } from '@shared/utils/password.util';
import { LoginDto } from './dto/login.dto';
import { LoginResponse } from '../domain/auth.interface';
import { RefreshTokenService } from './refresh-token.service';
import { AuditService } from '@modules/audit/application/audit.service';

const logger = new Logger('LoginService');

/**
 * LoginService
 *
 * Use case: Authenticate user credentials and return a JWT.
 *
 * - Looks the user up by name (no full user scan).
 * - Verifies the password against its bcrypt hash. A legacy plaintext value
 *   is accepted once and replaced by a hash.
 * - Returns the same error for an unknown user and a wrong password, so the
 *   response does not reveal which accounts exist.
 */
@Injectable()
export class LoginService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly refreshTokens: RefreshTokenService,
    private readonly audit: AuditService,
  ) {}

  async execute(credentials: LoginDto, ip?: string): Promise<LoginResponse> {
    // `pass` es select:false: se pide aquí de forma explícita, solo para verificarla.
    const user = await this.dataSource.getRepository(User).findOne({
      where: { userName: credentials.userName },
      select: { id: true, userName: true, mail: true, rol: true, pass: true },
    });

    if (!user) {
      logger.warn(`Login rejected for unknown user "${credentials.userName}"`);
      await this.audit.record({ action: 'auth.login_failed', actorName: credentials.userName, entityType: 'User', details: { reason: 'unknown_user' }, ip });
      throw new UnauthorizedException('Invalid credentials');
    }

    const { valid, needsRehash } = await verifyPassword(credentials.pass, user.pass);
    if (!valid) {
      logger.warn(`Login rejected: wrong password for user "${user.userName}"`);
      await this.audit.record({ action: 'auth.login_failed', actorId: user.id, actorName: user.userName, actorRole: user.rol, entityType: 'User', entityId: user.id, details: { reason: 'wrong_password' }, ip });
      throw new UnauthorizedException('Invalid credentials');
    }

    if (needsRehash) {
      await this.dataSource.getRepository(User).update(user.id, {
        pass: await hashPassword(credentials.pass),
      });
      logger.log(`Password upgraded to a hash for user "${user.userName}"`);
    }

    await this.audit.record({ action: 'auth.login', actorId: user.id, actorName: user.userName, actorRole: user.rol, entityType: 'User', entityId: user.id, ip });
    const access_token = this.refreshTokens.signAccess(user);
    const refresh_token = await this.refreshTokens.issue(user.id);

    return {
      access_token,
      refresh_token,
      user: {
        id: user.id,
        userName: user.userName,
        mail: user.mail,
        rol: user.rol,
      },
    };
  }
}
