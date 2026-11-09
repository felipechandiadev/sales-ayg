import type { ThrottlerOptions } from '@nestjs/throttler';

/**
 * Login brute-force limits, applied by ThrottlerGuard on POST /auth/login.
 *
 * - login-account: 5 attempts per minute for one account from one IP. Stops
 *   guessing a single password without blocking other users behind the same IP.
 * - login-ip: 30 attempts per minute from one IP, across accounts.
 */
const ATTEMPT_WINDOW_MS = 60_000;

export const LOGIN_THROTTLERS: ThrottlerOptions[] = [
  {
    name: 'login-account',
    ttl: ATTEMPT_WINDOW_MS,
    limit: 5,
    getTracker: async (req: { ip?: string; body?: { userName?: unknown } }) =>
      `${req.ip ?? 'unknown'}:${String(req.body?.userName ?? '').trim().toLowerCase()}`,
  },
  {
    name: 'login-ip',
    ttl: ATTEMPT_WINDOW_MS,
    limit: 30,
  },
];
