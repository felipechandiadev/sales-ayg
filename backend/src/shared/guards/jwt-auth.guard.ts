import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { UserRole } from '@modules/user/domain/user.entity';

/**
 * JWT Authentication Guard
 * Protects routes by validating JWT tokens from Authorization header
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}

/**
 * Role-based Authorization Guard
 * Usage: @UseGuards(JwtAuthGuard, new RoleGuard(UserRole.ADMIN))
 */
@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private readonly requiredRole: UserRole) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      return false;
    }

    return user.role === this.requiredRole || user.role === UserRole.ADMIN;
  }
}
