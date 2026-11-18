import { Logger, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { User } from '@modules/user/domain/user.entity';
import { hashPassword, verifyPassword } from '@shared/utils/password.util';
import { LoginDto } from './dto/login.dto';
import { LoginResponse, JwtPayload } from '../domain/auth.interface';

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
    private readonly jwtService: JwtService,
  ) {}

  async execute(credentials: LoginDto): Promise<LoginResponse> {
    // `pass` es select:false: se pide aquí de forma explícita, solo para verificarla.
    const user = await this.dataSource.getRepository(User).findOne({
      where: { userName: credentials.userName },
      select: { id: true, userName: true, mail: true, rol: true, pass: true },
    });

    if (!user) {
      logger.warn(`Login rejected for unknown user "${credentials.userName}"`);
      throw new UnauthorizedException('Invalid credentials');
    }

    const { valid, needsRehash } = await verifyPassword(credentials.pass, user.pass);
    if (!valid) {
      logger.warn(`Login rejected: wrong password for user "${user.userName}"`);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (needsRehash) {
      await this.dataSource.getRepository(User).update(user.id, {
        pass: await hashPassword(credentials.pass),
      });
      logger.log(`Password upgraded to a hash for user "${user.userName}"`);
    }

    const payload: JwtPayload = {
      sub: user.id,
      userName: user.userName,
      email: user.mail,
      role: user.rol,
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        id: user.id,
        userName: user.userName,
        mail: user.mail,
        rol: user.rol,
      },
    };
  }
}
