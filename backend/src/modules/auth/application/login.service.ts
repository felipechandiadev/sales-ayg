import { Logger, Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ListUsersService } from '@modules/user/application/list-users.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponse, JwtPayload } from '../domain/auth.interface';

const logger = new Logger('LoginService');

/**
 * LoginService
 *
 * Use case: Authenticate user credentials and return JWT token.
 * Validates userName and password, generates access_token.
 *
 * @implements execute
 */
@Injectable()
export class LoginService {
  constructor(
    private readonly listUsersService: ListUsersService,
    private readonly jwtService: JwtService,
  ) {}

  async execute(credentials: LoginDto): Promise<LoginResponse> {
    logger.log('[Auth] login - Attempting login for user:', credentials.userName);

    const users = await this.listUsersService.execute();
    logger.log('[Auth] login - Available users:', users.map(u => u.userName));
    
    const foundUser = users.find((u) => u && u.userName === credentials.userName);

    if (!foundUser) {
      logger.error('[Auth] login - User not found:', credentials.userName);
      logger.error('[Auth] login - Available usernames:', users.map(u => u.userName).join(', '));
      throw new UnauthorizedException('Invalid credentials');
    }

    if (foundUser.pass !== credentials.pass) {
      logger.error('[Auth] login - Invalid password for user:', foundUser.userName);
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: JwtPayload = {
      sub: foundUser.id,
      userName: foundUser.userName,
      email: foundUser.mail,
      role: foundUser.rol,
    };

    const access_token = this.jwtService.sign(payload);

    return {
      access_token,
      user: {
        id: foundUser.id,
        userName: foundUser.userName,
        mail: foundUser.mail,
        rol: foundUser.rol,
      },
    };
  }
}
