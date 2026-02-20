import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '@modules/user/application/user.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginResponse, JwtPayload } from '../domain/auth.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Validate user credentials and return login response with JWT token
   */
  async login(credentials: LoginDto): Promise<LoginResponse> {
    // Find user by userName
    const user = await this.userService.findAll(); // Get all users to search
    const foundUser = (await Promise.all(
      user.map(async (u) => {
        try {
          return await this.userService.findOne(u.id);
        } catch {
          return null;
        }
      }),
    )).find((u) => u && u.userName === credentials.userName);

    if (!foundUser) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Validate password (in production, use bcrypt comparison)
    // For now, direct comparison (should be hashed in real app)
    if (foundUser.pass !== credentials.pass) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Create JWT payload
    const payload: JwtPayload = {
      sub: foundUser.id,
      userName: foundUser.userName,
      email: foundUser.mail,
      role: foundUser.rol,
    };

    // Generate JWT token
    const access_token = this.jwtService.sign(payload);

    // Return login response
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

  /**
   * Validate JWT payload (used by Passport strategy)
   */
  async validateJwtPayload(payload: JwtPayload) {
    const user = await this.userService.findOne(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return user;
  }

  /**
   * Change user password
   */
  async changePassword(userId: string, data: ChangePasswordDto) {
    // Validate passwords match
    if (data.newPassword !== data.confirmPassword) {
      throw new BadRequestException('Las contraseñas no coinciden');
    }

    // Get user
    const user = await this.userService.findOne(userId);

    // Verify current password
    if (user.pass !== data.currentPassword) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    // Update password
    await this.userService.update(userId, { pass: data.newPassword });

    return { message: 'Contraseña actualizada correctamente' };
  }
}
