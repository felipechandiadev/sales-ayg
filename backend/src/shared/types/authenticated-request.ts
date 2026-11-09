import type { Request } from 'express';
import type { AuthContext } from '@modules/auth/domain/auth.interface';

/** Express request after JwtAuthGuard has populated req.user. */
export type AuthenticatedRequest = Request & { user: AuthContext };
