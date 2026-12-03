// pm2: backend (3020), web-admin (3021), web-seller (3022).
// Las variables de deploy/production.env tienen prioridad sobre el .env de la raíz (que solo aporta secretos).
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { parseEnv } = require('node:util');

const root = join(__dirname, '..');
const prod = parseEnv(readFileSync(join(__dirname, 'production.env'), 'utf8'));

module.exports = {
  apps: [
    {
      name: 'sales-backend',
      cwd: join(root, 'backend'),
      script: 'dist/main.js',
      env: { ...prod, PORT: 3020 },
    },
    {
      name: 'sales-admin',
      cwd: join(root, 'web-admin'),
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3021',
      env: { ...prod, NEXTAUTH_URL: prod.ADMIN_URL },
    },
    {
      name: 'sales-seller',
      cwd: join(root, 'web-seller'),
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3022',
      env: { ...prod, NEXTAUTH_URL: prod.SELLER_URL },
    },
  ],
};
