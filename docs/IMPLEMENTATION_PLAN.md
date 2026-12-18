# AtoZ Movies — Phased Implementation Plan

## Phase 0 (Current — Audit Only)
- Inspect both repositories on `feat/p0-audit-and-stabilization` branches.
- Produce `docs/PROJECT_AUDIT.md`, `docs/IMPLEMENTATION_PLAN.md`, `docs/API_DOCUMENTATION.md`, and `docs/SECURITY_REVIEW.md`.
- **Stop and await approval before modifying application code or pushing.**

## Phase 1 (P0 — CI, Tests & Stability)
1. Fix `backend/tests/api.test.js` `mockOtpFindOne` chainable `.sort()` mock and add regression tests for expired, invalid, wrong-purpose, already-used, and exhausted-attempt OTPs.
2. Add ESLint to `backend/` and update `.github/workflows/ci.yml` to run syntax, lint, tests, coverage, and Express import check.
3. Verify `frontend/` ESLint, Vitest, and CI workflow.

## Phase 2 (P0/P1 — Backend Security & Reliability)
1. Enforce `purpose` matching in `verifyOtpRecord(email, otp, expectedPurpose)`.
2. Upgrade `multer` from `1.4.5-lts.2` to `2.x` and run `npm audit`.
3. Separate `/api/v1/health` (readiness returning `503` if MongoDB disconnected) and `/api/v1/health/live` (liveness).
4. Add `validateObjectId` middleware on `:id` and `:movieId` params.
5. Harden CSRF origin checks for cookie-authenticated mutations and document cross-site cookie strategy.

## Phase 3 (P1 — Frontend UX & Admin Modularization)
1. Split `AdminDashboardPage.jsx` (1,311 lines) into modular tab components under `src/components/admin/`.
2. Remove unused frontend dependencies (`framer-motion`, `react-hook-form`, `@hookform/resolvers`, `zod`) if unused, or wire them cleanly.
3. Audit mobile responsiveness, accessibility labels, and error/empty/loading states.

## Phase 4 (P2 — Performance, PWA & SEO)
1. Verify Service Worker never caches `/api/` or auth responses; add app-update prompt.
2. Evaluate static prerendering for public `/movies/:slug` and `/blog/:slug` on Vercel.

## Phase 5–8 (P2/P3 — Discovery, Community, Docs & Readiness)
1. Expand rule-based recommendations, movie calendar, and admin analytics using real DB records.
2. Update `README.md`, `docs/DEPLOYMENT.md`, `docs/ENVIRONMENT_VARIABLES.md`, `docs/DATABASE.md`, and `docs/TESTING.md`.
