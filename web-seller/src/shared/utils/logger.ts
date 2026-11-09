/**
 * Development-only logging.
 *
 * `debug` and `info` are silent in production builds. `console.warn` and
 * `console.error` are intentionally not wrapped: they are the only console
 * methods allowed by the `no-console` lint rule.
 */
const isDevelopment = process.env.NODE_ENV !== 'production';

export const logger = {
  debug: (...args: unknown[]): void => {
    // eslint-disable-next-line no-console -- this helper is the one sanctioned console caller
    if (isDevelopment) console.debug(...args);
  },
  info: (...args: unknown[]): void => {
    // eslint-disable-next-line no-console -- this helper is the one sanctioned console caller
    if (isDevelopment) console.info(...args);
  },
};
