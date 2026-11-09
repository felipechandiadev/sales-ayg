import { SetMetadata } from '@nestjs/common';
import { UserRole } from '@modules/user/domain/user.entity';

export const ROLES_KEY = 'roles';

/**
 * Restricts a route to the given roles. ADMIN always passes (see RolesGuard).
 * Routes without @Roles are available to any authenticated user.
 */
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
