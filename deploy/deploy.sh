#!/usr/bin/env bash
# Despliegue en el VPS. Se ejecuta EN el servidor, dentro del clon del repo:  ./deploy/deploy.sh
# Requisitos: Node >= 20.12, pm2, PostgreSQL, git, y un .env con secretos en la raíz del repo.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env ] || { echo "Falta .env en $(pwd) (copiar .env.example y completar secretos)"; exit 1; }

echo "==> Código"
git pull --ff-only

# Sin NODE_ENV=production aún: npm ci debe instalar también devDependencies (tsc, ts-node).
echo "==> Dependencias"
for app in backend web-admin web-seller; do (cd "$app" && npm ci); done

# Respaldo de la base antes de migrar (se conservan los últimos 7)
echo "==> Respaldo"
mkdir -p backups
eval "$(node -e "
const { parseEnv } = require('node:util');
const e = parseEnv(require('fs').readFileSync('.env', 'utf8'));
for (const k of ['DATABASE_HOST','DATABASE_PORT','DATABASE_USER','DATABASE_PASSWORD','DATABASE_NAME'])
  console.log('export ' + k + '=' + JSON.stringify(e[k] ?? ''));
")"
PGPASSWORD="$DATABASE_PASSWORD" pg_dump -h "$DATABASE_HOST" -p "$DATABASE_PORT" -U "$DATABASE_USER" \
  -Fc "$DATABASE_NAME" -f "backups/db-$(date +%Y%m%d-%H%M%S).dump"
ls -1t backups/db-*.dump | tail -n +8 | xargs -r rm --

# Variables públicas de producción (NEXT_PUBLIC_* se incrustan al compilar)
set -a; . deploy/production.env; set +a

echo "==> Build"
(cd backend && npm run build)
(cd web-admin && NEXTAUTH_URL="$ADMIN_URL" npm run build)
(cd web-seller && NEXTAUTH_URL="$SELLER_URL" npm run build)

echo "==> Migraciones"
(cd backend && npm run migration:run)

echo "==> Procesos"
pm2 startOrReload deploy/ecosystem.config.js --update-env
pm2 save
pm2 status
