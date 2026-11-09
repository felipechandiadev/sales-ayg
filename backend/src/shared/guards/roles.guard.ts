import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@modules/user/domain/user.entity';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Role-based authorization. Registered globally after JwtAuthGuard.
 * - No @Roles on the route: any authenticated user may call it.
 * - ADMIN always passes.
 * - Otherwise the user's role must be listed in @Roles.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const user = context.switchToHttp().getRequest().user;
    if (!user) return false;
    if (user.role === UserRole.ADMIN) return true;
    return required.includes(user.role);
  }
}
