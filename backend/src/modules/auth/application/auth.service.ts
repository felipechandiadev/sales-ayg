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
    console.log('[Auth] login - Attempting login for user:', credentials.userName);
    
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
      console.error('[Auth] login - User not found:', credentials.userName);
      throw new UnauthorizedException('Invalid credentials');
    }

    console.log('[Auth] login - User found with ID:', foundUser.id);

    // Validate password (in production, use bcrypt comparison)
    // For now, direct comparison (should be hashed in real app)
    if (foundUser.pass !== credentials.pass) {
      console.error('[Auth] login - Invalid password for user:', foundUser.userName);
      throw new UnauthorizedException('Invalid credentials');
    }

    // Create JWT payload
    const payload: JwtPayload = {
      sub: foundUser.id,
      userName: foundUser.userName,
      email: foundUser.mail,
      role: foundUser.rol,
    };

    console.log('[Auth] login - Creating JWT with payload:', { sub: payload.sub, userName: payload.userName });

    // Generate JWT token
    const access_token = this.jwtService.sign(payload);

    console.log('[Auth] login - JWT generated successfully');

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
    console.log('[Auth] validateJwtPayload - Looking for user with ID:', payload.sub);
    try {
      const user = await this.userService.findOne(payload.sub);
      if (!user) {
        console.error('[Auth] validateJwtPayload - User NOT found for ID:', payload.sub);
        throw new UnauthorizedException('User not found');
      }
      console.log('[Auth] validateJwtPayload - User found:', user.userName);
      return user;
    } catch (error: any) {
      // userService.findOne throws NotFoundException if user doesn't exist
      // Convert to UnauthorizedException for proper 401 response
      console.error('[Auth] validateJwtPayload - Error finding user:', error.message);
      throw new UnauthorizedException('User not found');
    }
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
