// setup file executed before the Jest test suite
// we can apply any global mocks or environment tweaks here

// Point the application's TypeORM config at the test database when one is
// provided. AppModule reads DATABASE_* when it is loaded, so this must run
// before any test file imports it.
if (process.env.TEST_DB_HOST) {
  process.env.DATABASE_HOST = process.env.TEST_DB_HOST;
  process.env.DATABASE_PORT = process.env.TEST_DB_PORT ?? '5432';
  process.env.DATABASE_USER = process.env.TEST_DB_USER ?? 'postgres';
  process.env.DATABASE_PASSWORD = process.env.TEST_DB_PASSWORD ?? 'postgres';
  process.env.DATABASE_NAME = process.env.TEST_DB_NAME ?? 'salestest';
}

// JWT signing secret for tests only (this file is loaded only by Jest).
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'test-only-jwt-secret';

// disable logging during tests to keep output clean
jest.spyOn(console, 'log').mockImplementation(() => {});
jest.spyOn(console, 'warn').mockImplementation(() => {});
jest.spyOn(console, 'error').mockImplementation(() => {});
