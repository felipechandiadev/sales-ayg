import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthContext } from '@modules/auth/domain/auth.interface';

/**
 * Injects the authenticated user set by JwtAuthGuard.
 * Throws if the route is public and no user is present.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthContext => {
  const request = ctx.switchToHttp().getRequest();
  if (!request.user) {
    throw new Error('CurrentUser used on a route without an authenticated user');
  }
  return request.user as AuthContext;
});
