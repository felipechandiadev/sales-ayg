# Despliegue (VPS 72.62.97.131, servidor compartido con Nginx + certbot + pm2)

Hosts: `ventas` → seller (3022), `admin.ventas` → admin (3021), `core.ventas` → backend (3020), todos `.ayg-chile.cloud`.

## Primera vez
1. Requisitos: Node >= 20.12, pm2, PostgreSQL, Nginx, certbot y git (ya están en el VPS).
2. El repo vive en `/root/sales`.
3. Crear la base: `createdb sales-ayg` y copiar `.env.example` a `.env` (raíz del repo). Completar `DATABASE_*`,
   `JWT_SECRET`, `NEXTAUTH_SECRET` (`openssl rand -hex 32`). Con `chmod 600 .env`.
4. Nginx y TLS: seguir las instrucciones del encabezado de `deploy/nginx-ventas.conf`.
5. `./deploy/deploy.sh`.
6. Datos de prueba (opcional): `cd backend && npm run seed`.

## Cada despliegue
`cd /root/sales && ./deploy/deploy.sh`

## Notas
- Los archivos subidos viven en `backend/public/uploads`; `git pull` no los toca. Incluirlos en el respaldo del servidor.
- Los respaldos de la base quedan en `backups/` (últimos 7).
- Las URLs públicas están en `deploy/production.env`.
