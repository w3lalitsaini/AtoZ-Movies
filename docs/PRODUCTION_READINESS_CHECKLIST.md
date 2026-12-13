# Production Readiness Checklist

## Security & Secrets
- [x] Remove hardcoded SMTP credentials from `app/api/auth/send-otp/route.ts`
- [x] Enforce `isVerified` on login (`lib/auth.ts`)
- [x] Enforce OTP expiry in code, max 5 attempts, and post-success deletion (`services/auth.service.ts`)
- [x] Strong password validation (`schemas/auth.schema.ts`)
- [x] Server-side `middleware.ts` protecting `/admin/*`, `/api/admin/*`, `/user/*`
- [x] Lock down all 6 `/api/admin/agent/*` routes and fail-closed `/api/cron/agent-run`
- [x] Secure `/api/upload` (RBAC, MIME allowlist, 5 MB limit, SSRF URL check)
- [x] Strip `password` from `User` model (`select: false`) and `/api/admin/users`
- [x] Strip `downloadLinks` from public `/api/movies/[slug]` and use rights-aware `streamingLinks`
- [ ] **MANUAL BLOCKER:** Revoke/rotate the old Gmail App Password exposed in commit `0eaa78b`

## Quality & Build
- [x] `npm run lint` passes with **0 errors** (64 non-blocking warnings)
- [x] `npm test` passes (**11 files, 40 tests** — mocked DB/session/Redis)
- [x] `npx tsc --noEmit` passes (**0 errors**)
- [x] `npm run build` passes (**70 routes generated**)

## Staging & Browser Verification (Pending Isolated Staging Env)
- [ ] Provision isolated staging MongoDB, rotated SMTP, Cloudinary, and Upstash Redis
- [ ] Verify live OTP registration, expiry, resend, login, and password reset
- [ ] Verify live Admin CMS CRUD, review moderation, AI draft approval, and Cloudinary upload
- [ ] Verify Desktop, Tablet, and Mobile layouts in a real browser
- [ ] Verify `GET /sitemap.xml`, `GET /robots.txt`, and rendered `<head>` metadata on staging URL

## Operations
- [x] Backup, migration, health check, and rollback procedures documented in `DEPLOY.md`
- [ ] Take a verified `mongodump` backup of production database prior to deployment
