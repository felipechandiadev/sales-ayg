import { describe, it, expect, vi, afterEach } from 'vitest';

async function loadLogger(nodeEnv: string) {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', nodeEnv);
  return (await import('@/shared/utils/logger')).logger;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('logger (web-seller)', () => {
  it('stays silent for debug in production', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const logger = await loadLogger('production');
    logger.debug('hidden');
    expect(debug).not.toHaveBeenCalled();
  });

  it('writes debug outside production', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const logger = await loadLogger('development');
    logger.debug('visible');
    expect(debug).toHaveBeenCalledWith('visible');
  });
});
