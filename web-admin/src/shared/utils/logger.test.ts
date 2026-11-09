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

describe('logger', () => {
  it('stays silent for debug and info in production', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const logger = await loadLogger('production');
    logger.debug('hidden');
    logger.info('hidden');
    expect(debug).not.toHaveBeenCalled();
    expect(info).not.toHaveBeenCalled();
  });

  it('writes debug and info outside production', async () => {
    const debug = vi.spyOn(console, 'debug').mockImplementation(() => {});
    const logger = await loadLogger('development');
    logger.debug('visible', 1);
    expect(debug).toHaveBeenCalledWith('visible', 1);
  });
});
