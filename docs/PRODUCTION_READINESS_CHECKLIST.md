# Production Readiness Checklist

## Git & Release Hygiene
- [x] `.env.staging.example`, `docs/STAGING_SETUP.md`, `docs/BACKGROUND_JOBS_ARCHITECTURE.md`, `docs/GEMINI_SETUP.md`, and `docs/VERCEL_DEPLOYMENT.md` prepared
- [x] `npm run lint` passes (**0 errors**, 64 non-blocking warnings)
- [x] `npm test` passes (**13 files, 52 tests** — mocked DB/session/Inngest/Gemini)
- [x] `npx tsc --noEmit` passes (**0 errors**)
- [x] `npm run build` passes (**72 routes generated**)

## Security & Secrets
- [x] Hardcoded SMTP credentials removed from source (`services/auth.service.ts` uses `process.env`)
- [x] `isVerified`, OTP expiry, attempt lockouts, and strong passwords enforced
- [x] `middleware.ts` + per-route `requireRole` RBAC on all admin/user/blog/agent endpoints
- [x] Rate limiting on OTP, auth, newsletter, and `POST /api/admin/agent/create-manual`
- [x] SSRF + `redirect: "manual"` protection on media upload and social distributor webhooks
- [ ] **MANUAL BLOCKER:** Confirm the old Gmail App Password in commit `0eaa78b` has been revoked/rotated

## Staging Infrastructure & Live Verification
- [ ] Provision isolated staging `.env.staging` (MongoDB Atlas Free, Inngest Cloud Free, Gemini API, rotated SMTP, Cloudinary, TMDB)
- [ ] Deploy Vercel Preview and sync `/api/inngest` in Inngest Cloud dashboard
- [ ] Run live AI pipeline tests (`async` via Inngest, `sync`, duplicate `idempotencyKey`, `enqueue_failed` retry, disabled agent, kill switch)
- [ ] Run Desktop, Tablet, and Mobile browser E2E tests against staging URL
- [ ] Verify live `GET /sitemap.xml` and `GET /robots.txt` on staging URL

## Operations
- [x] Backup, migration, health check, and rollback procedures documented in `DEPLOY.md`
- [ ] Take a verified `mongodump` backup of production database before deployment
