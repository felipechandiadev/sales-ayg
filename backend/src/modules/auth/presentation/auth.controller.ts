import { Body, Controller, Post, UseGuards, Request } from '@nestjs/common';
import { LoginService } from '../application/login.service';
import { ChangePasswordService } from '../application/change-password.service';
import { LoginDto } from '../application/dto/login.dto';
import { RefreshDto } from '../application/dto/refresh.dto';
import { RefreshTokenService, IssuedTokens } from '../application/refresh-token.service';
import { ChangePasswordDto } from '../application/dto/change-password.dto';
import { LoginResponse } from '../domain/auth.interface';
import { JwtAuthGuard } from '@shared/guards/jwt-auth.guard';
import { Public } from '@shared/decorators/public.decorator';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthenticatedRequest } from '@shared/types/authenticated-request';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly loginService: LoginService,
    private readonly changePasswordService: ChangePasswordService,
    private readonly refreshTokens: RefreshTokenService,
  ) {}

  @Public()
  // Brute-force protection: 5 attempts per minute per IP
  @UseGuards(ThrottlerGuard)
  @Post('login')
  async login(@Body() credentials: LoginDto, @Request() req: AuthenticatedRequest): Promise<LoginResponse> {
    return this.loginService.execute(credentials, req.ip);
  }

  /** Cambia el refresh token por un access token nuevo y un refresh token nuevo (el anterior queda inválido). */
  // Sin límite por IP: el token es aleatorio de 384 bits (no se adivina) y los frontends renuevan desde un mismo servidor.
  @Public()
  @Post('refresh')
  async refresh(@Body() body: RefreshDto): Promise<IssuedTokens> {
    return this.refreshTokens.rotate(body.refresh_token);
  }

  /** Cierra la sesión: el refresh token y los que salieron de él dejan de servir. */
  @Public()
  @Post('logout')
  async logout(@Body() body: RefreshDto): Promise<{ message: string }> {
    await this.refreshTokens.logout(body.refresh_token);
    return { message: 'Sesión cerrada' };
  }

  @Post('change-password')
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @Request() req: AuthenticatedRequest,
    @Body() data: ChangePasswordDto,
  ) {
    return this.changePasswordService.execute(req.user.userId, data);
  }
}
