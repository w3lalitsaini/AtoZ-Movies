# Staging Verification Report

**Date:** 2026-12-13  
**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`  
**HEAD Commit:** `f52c4cf` (+ uncommitted AI worker/activation/security changes in working tree)  
**Final Decision:** **NO-GO** for Production

---

## 1. Automated Quality & Mocked Verification Matrix

| Test ID | Scope | Mode | Expected | Actual | Status | Evidence |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **QA-01** | ESLint (`npm run lint`) | Static | 0 errors | 0 errors, 64 warnings | **PASS** | `npm run lint` exit 0 |
| **QA-02** | TypeScript (`npx tsc --noEmit`) | Static | 0 errors | 0 errors | **PASS** | `tsc` exit 0 |
| **QA-03** | Production Build (`npm run build`) | Build | Compiles cleanly | 70 routes built, 0 Redis errors | **PASS** | `next build` exit 0 |
| **QA-04** | Unit & Mocked API Tests (`npm test`) | Mocked DB/Session/BullMQ | All tests pass | 13 files, 53 tests passed | **PASS** | `vitest run` exit 0 |

---

## 2. Security & Pipeline Test Matrix (Mocked vs. Live Staging)

| Test ID | Scenario | Mode | Expected | Actual | Status | Evidence / Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | Unauthenticated / non-admin on `/api/admin/*` | Mocked (`next-auth`) | `401` / `403` | `401` / `403` | **PASS** | `tests/auth/admin-routes.test.ts`, `tests/ai/worker-and-activation.test.ts` |
| **SEC-02** | Disabled `systemEnabled` or disabled agent | Mocked `AgentConfig` | `409` API / `UnrecoverableError` worker | `409` / `UnrecoverableError` | **PASS** | `tests/ai/worker-and-activation.test.ts` |
| **SEC-03** | SSRF & redirect protection on social webhooks | Unit (`isSafeExternalUrl` + `redirect: "manual"`) | Private/metadata IPs blocked | Blocked (`status: "failed"`, `posted: false`) | **PASS** | `tests/security/url.test.ts`, `tests/ai/worker-and-activation.test.ts` |
| **SEC-04** | Rate limiting on `send-otp` & `create-manual` | Unit (`checkRateLimit`) | `429` after threshold | In-memory limiter enforces limit | **PASS** | `tests/security/rate-limit.test.ts`, `app/api/admin/agent/create-manual/route.ts` |
| **SEC-05** | Duplicate job prevention (`buildDeterministicJobId`) | Unit | Same normalized title yields same `jobId` | Deterministic `jobId` generated | **PASS** | `tests/ai/worker-and-activation.test.ts` |
| **SEC-06** | Unconfigured social distributor state | Unit | Honest `not_configured`, `posted: false` | Returns `not_configured` for all 3 | **PASS** | `tests/ai/worker-and-activation.test.ts` |
| **STG-01** | Live MongoDB Atlas staging CRUD & indexes | Live Staging | Real DB persistence | Not executed | **BLOCKED** | No `.env.staging` / isolated staging DB |
| **STG-02** | Live Redis + persistent BullMQ worker (`jobs/agent-worker.ts`) | Live Staging | Real queue → worker → `AIJob`/`AgentLog` | Not executed | **BLOCKED** | No staging Redis or persistent worker host |
| **STG-03** | Live TMDB + Groq + Cloudinary + rotated SMTP | Live Staging | Real external API & email delivery | Not executed | **BLOCKED** | Old Gmail App Password rotation not confirmed; no staging keys |
| **BRW-01** | Desktop, Tablet & Mobile browser journeys | Live Staging Browser | Responsive UI, auth, search, admin | Not executed | **BLOCKED** | No live staging URL provisioned |

---

## 3. Blockers Preventing Production GO

1. **No Isolated Staging Infrastructure Configured:** `.env.staging` and `.env.test` do not exist; live DB/Redis/SMTP/Cloudinary tests were blocked to protect production data.
2. **Uncommitted AI Worker Changes:** AI worker, activation, distributor, and rate-limit changes are currently in the working tree (uncommitted after `f52c4cf`).
3. **Exposed Historical SMTP Secret:** The Gmail App Password in commit `0eaa78b` must be confirmed rotated in Google Account settings.
4. **Separate Worker Deployment Required:** Vercel serverless cannot run persistent BullMQ workers; `jobs/agent-worker.ts` must be deployed to a persistent Node host if `mode: "async"` or cron queueing is used.
