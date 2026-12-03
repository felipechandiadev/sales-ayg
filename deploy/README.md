# Despliegue (VPS 72.62.97.131)

Hosts: `ventas` → seller (3022), `admin.ventas` → admin (3021), `core.ventas` → backend (3020), todos `.ayg-chile.cloud`.

## Primera vez
1. Instalar Node >= 20.12, pm2 (`npm i -g pm2`), PostgreSQL, Caddy y git.
2. Clonar el repo en `/opt/sales-ayg`.
3. Crear la base: `createdb sales-ayg` y copiar `.env.example` a `.env` (raíz del repo). Completar `DATABASE_*`,
   `JWT_SECRET`, `NEXTAUTH_SECRET` (`openssl rand -hex 32`). Con `chmod 600 .env`.
4. Copiar `deploy/Caddyfile` a `/etc/caddy/Caddyfile` y `systemctl reload caddy`.
5. `./deploy/deploy.sh`, y la primera vez: `pm2 startup` para que arranque con el servidor.
6. Datos de prueba (opcional): `cd backend && npm run seed`.

## Cada despliegue
`cd /opt/sales-ayg && ./deploy/deploy.sh`

## Notas
- Los archivos subidos viven en `backend/public/uploads`; `git pull` no los toca. Incluirlos en el respaldo del servidor.
- Los respaldos de la base quedan en `backups/` (últimos 7).
- Las URLs públicas están en `deploy/production.env`.
