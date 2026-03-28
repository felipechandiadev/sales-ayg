import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ListUsersService } from '@modules/user/application/list-users.service';
import { GetUserByIdService } from '@modules/user/application/get-user-by-id.service';
import { UpdateUserService } from '@modules/user/application/update-user.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginResponse, JwtPayload } from '../domain/auth.interface';

@Injectable()
export class AuthWriteService {
  constructor(
    private readonly listUsersService: ListUsersService,
    private readonly getUserByIdService: GetUserByIdService,
    private readonly updateUserService: UpdateUserService,
    private readonly jwtService: JwtService,
  ) {}

  async login(credentials: LoginDto): Promise<LoginResponse> {
    console.log('[Auth] login - Attempting login for user:', credentials.userName);

    const users = await this.listUsersService.execute();
    const foundUser = users.find((u) => u && u.userName === credentials.userName);

    if (!foundUser) {
      console.error('[Auth] login - User not found:', credentials.userName);
      throw new UnauthorizedException('Invalid credentials');
    }

    if (foundUser.pass !== credentials.pass) {
      console.error('[Auth] login - Invalid password for user:', foundUser.userName);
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

  async changePassword(userId: string, data: ChangePasswordDto) {
    if (data.newPassword !== data.confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }

    const user = await this.getUserByIdService.execute(userId);

    if (user.pass !== data.currentPassword) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    await this.updateUserService.execute(userId, { pass: data.newPassword });

    return { message: 'Contraseña actualizada correctamente' };
  }
}
