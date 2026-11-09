import { Body, Controller, Post, UseGuards, Request } from '@nestjs/common';
import { LoginService } from '../application/login.service';
import { ChangePasswordService } from '../application/change-password.service';
import { LoginDto } from '../application/dto/login.dto';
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
  ) {}

  @Public()
  // Brute-force protection: 5 attempts per minute per IP
  @UseGuards(ThrottlerGuard)
  @Post('login')
  async login(@Body() credentials: LoginDto): Promise<LoginResponse> {
    return this.loginService.execute(credentials);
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
