# sales-ayg

Sistema de ventas, cobranza y contabilidad.

## Estructura

| Carpeta | Descripción |
|---|---|
| `backend/` | API NestJS + TypeORM (PostgreSQL) |
| `web-admin/` | Panel administrativo (Next.js, puerto 3021) |
| `web-seller/` | App para vendedores (Next.js) |
| `docs/` | Documentación. Índice de backend: `docs/backend/BACKEND_DOCUMENTATION_INDEX.md` |
| `dev-docs/` | Notas de desarrollo |

## Requisitos

- Node.js 20
- PostgreSQL (copiar `.env.example` a `.env` en la raíz (lo usan las tres apps))

## Comandos

Cada app se instala y verifica por separado:

```bash
cd backend      # o web-admin / web-seller
npm ci
npx tsc --noEmit
npm run build
```

Backend:

```bash
npm run start:dev   # desarrollo
npm run seed:dev    # datos de prueba
npm test            # tests (en construcción)
```

## CI

GitHub Actions (`.github/workflows/ci.yml`) ejecuta typecheck y build de las tres apps en cada push a `main` y en cada pull request.
