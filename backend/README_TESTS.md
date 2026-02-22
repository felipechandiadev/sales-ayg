# Backend Test Setup

This repository uses Jest + Supertest to exercise the NestJS API endpoints. The
suite is located under `backend/test/` and is configured via `jest.config.js`.

## Installing dependencies

Before running the tests, install the additional dev dependencies:

```bash
cd backend
npm install --save-dev jest ts-jest @types/jest supertest @types/supertest
```

> If you already have `npm install` run earlier, just re-run it after adding the
> new packages. The dependencies are also declared in `package.json`.


## Running the tests

From the `backend` folder:

```bash
npm run test        # runs once
npm run test:watch  # reruns on file changes
```

The example suite (`app.e2e-spec.ts`) boots the entire Nest application using an
in-memory SQLite database. All usual controllers (`/products`, `/categories`,
`/units`, `/customers`, `/users`, etc.) are exercised with a simple GET request,
and additional assertions may be added as needed.

### Adding new endpoint tests

1. Create a new `.spec.ts` file under `backend/test/` (e.g. `auth.e2e-spec.ts`).
2. Import `app` from the existing setup or re-bootstrap it as shown in
   `app.e2e-spec.ts`.
3. Use `supertest` to hit the desired route and assert on the response status/
   body.
4. If the route is protected by `JwtAuthGuard`, the global override in the
   setup file already bypasses authentication for you.

Feel free to add more sophisticated scenarios (creating records before a GET,
validating error cases, etc.), or split the large `app.e2e-spec.ts` into module‑
specific suites for clarity.
