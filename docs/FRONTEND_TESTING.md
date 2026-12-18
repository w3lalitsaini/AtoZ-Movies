# AtoZ Movies — Frontend Testing Guide

## Commands
- `npm run lint` — ESLint across `src/` and `tests/`
- `npm test` — Vitest + React Testing Library (`tests/frontend.test.jsx`)
- `npm run build` — Vite production bundle (`dist/`)
- `npm run test:e2e` — Playwright Chromium smoke tests (`tests/e2e/smoke.spec.js`) against `vite preview`

## Coverage
- **Unit & Component Tests (`tests/frontend.test.jsx`):**
  - Password strength evaluator and `PasswordStrengthMeter`
  - `MovieCard` metadata, rating, quality badge, and missing-poster fallback
  - `NotFoundPage`
  - `useThemeStore` toggle & `localStorage` persistence
  - `ProtectedRoute` unauthenticated & role-restricted redirects
  - `getApiErrorMessage` timeout, network, and API error formatting
  - `ErrorBoundary` fallback rendering
- **Playwright E2E (`tests/e2e/smoke.spec.js`):**
  - Homepage, dark mode toggle, `/movies` filters, `/auth/login`, `/auth/register`, `/auth/verify`, `/auth/reset-password`, `/profile` & `/admin` protection redirects, mobile drawer (`390px`) overflow/Escape close, and 404 route.
