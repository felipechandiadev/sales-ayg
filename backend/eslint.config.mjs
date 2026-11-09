import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      // Runtime code logs through the Nest Logger. Seeds and scripts run from a terminal.
      'no-console': ['error', { allow: ['warn', 'error'] }],
      // Tracked debt, reported as warnings and ratcheted in CI.
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
    },
  },
  {
    files: ['src/seed*.ts', 'src/seeds/**/*.ts', 'src/verify-transactions.ts', 'src/test-endpoint-response.ts'],
    rules: { 'no-console': 'off' },
  },
);
