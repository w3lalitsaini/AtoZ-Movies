# Testing & Verification Guide

## Frontend (`AtoZ-Movies`)

```bash
npm run lint
npm run build
```

- **Linting:** ESLint checks all files under `src/` with zero warnings/errors.
- **Build:** `npm run build` runs Vite production bundling to `dist/`.
- **Note for Windows environments:** If Windows Application Control blocks native `rollup.win32-x64-msvc.node` (`ERR_DLOPEN_FAILED`), run `npm run build` in GitHub Actions CI (Linux) or Vercel.

## Backend (`AtoZ-Movies-Backend`)

```bash
npm run lint
npm test
node --check server.js
node -e "import('./src/app.js').then(() => console.log('Express app OK'))"
```

- **Unit & API Tests:** `npm test` runs `vitest run` (`tests/api.test.js`) with mocked Mongoose models covering:
  - Health readiness (`503` when DB disconnected) & liveness (`200`).
  - Auth OTP validation (expired OTP -> `400`, invalid OTP -> `400`, exhausted attempts -> `429`, wrong purpose -> `400`, missing/used OTP -> `400`).
  - Malformed ObjectId rejection (`400`) via `validateObjectId`.
  - Movie listing & slug lookup.
  - Admin RBAC enforcement.
- **CI:** Both repositories include `.github/workflows/ci.yml` running lint, checks, and tests/builds on every push and PR.
