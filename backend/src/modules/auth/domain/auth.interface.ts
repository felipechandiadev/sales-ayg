import { UserRole } from '@modules/user/domain/user.entity';

/**
 * JWT Payload interface
 * Contains minimal user info required for authentication
 */
export interface JwtPayload {
  sub: string;          // User ID
  userName: string;
  email: string;
  role: UserRole;
  iat?: number;         // Issued at
  exp?: number;         // Expiration time
}

/**
 * Login credentials interface
 */
export interface LoginCredentials {
  userName: string;
  pass: string;
}

/**
 * Login response interface
 */
export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  user: {
    id: string;
    userName: string;
    mail: string;
    rol: UserRole;
  };
}

/**
 * Auth context after JWT validation
 */
export interface AuthContext {
  userId: string;
  userName: string;
  email: string;
  role: UserRole;
}
