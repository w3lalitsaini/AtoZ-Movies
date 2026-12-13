# Security Remediation Report

**Date:** 2026-12-13  
**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`

---

## 1. Exposed SMTP Credentials Remediation

- **Location:** Previously hardcoded in `app/api/auth/send-otp/route.ts` (lines 33–36).
- **Current Working Tree Status:** **REMEDIATED.** `app/api/auth/send-otp/route.ts` now delegates to `services/auth.service.ts`, which reads `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` exclusively from `process.env` and returns `503` if unconfigured.
- **Repository Scan:** `Select-String` across all `git ls-files` confirmed zero hardcoded Gmail passwords, MongoDB URIs, Groq keys, or Cloudinary secrets remain in tracked source files (only safe placeholders in `.env.example` and default host `"smtp.gmail.com"` in `services/auth.service.ts:24`).
- **Git History Check:** Commit `0eaa78b` (`first commit`) contains the legacy `send-otp/route.ts` prior to Phase 1 remediation.
- **Mandatory Manual Action:** **Revoke/rotate the old Gmail App Password immediately** in the Google Account security settings (and/or rewrite git history with `git filter-repo` if the repo was ever public), then set fresh `SMTP_USER` and `SMTP_PASS` values in `.env` and Vercel environment settings.

---

## 2. Authentication, OTP & RBAC Hardening

| Area | Vulnerability Found | Remediation Applied | Verification |
| :--- | :--- | :--- | :--- |
| **Login (`lib/auth.ts`)** | `isVerified` not checked; account enumeration via `"Account has been banned"`; 30-day stale JWT | Password verified first; `isVerified` enforced; `jwt` callback re-checks `isBanned`, `isVerified`, `role`, and `tokenVersion` | `tsc`, `next build` |
| **OTP (`models/OTP.ts`, `services/auth.service.ts`)** | TTL `expires: "5m"` (~10m window); expiry not checked in code; no attempt limit; `randomInt` excluded `999999` | Fixed TTL to `expires: 0`; explicit `expiresAt <= Date.now()` check; max 5 failed attempts lockout; post-success OTP deletion; `randomInt(100000, 1000000)` | `tests/auth/auth-service.test.ts` (5 tests) |
| **Password Policy (`schemas/auth.schema.ts`)** | `minlength: 6` ran on 60-char bcrypt hash | Enforced 8–128 chars with upper, lower, and number/symbol via Zod | `tests/auth/auth-service.test.ts` |
| **Registration Leak (`app/api/auth/register/route.ts`)** | Returned full `user` doc including bcrypt hash | Unified with `/api/users/register` returning `{ id, name, email }` only | `tsc`, code inspection |
| **Admin AI Endpoints (`app/api/admin/agent/*`)** | 6 endpoints completely unauthenticated; `$set: body` mass assignment | Added `requireRole(["admin", "owner"])` on all 6 routes + Zod allowlist on `config` | `tests/auth/admin-routes.test.ts` |
| **Cron (`app/api/cron/agent-run/route.ts`)** | Fail-open when `AGENT_SECRET` unset; missing `connectDB()` | Fail-closed (`!secret` returns `401`) + `await connectDB()` | `tests/auth/admin-routes.test.ts` |
| **Media Upload (`app/api/upload/route.ts`)** | `GET` unauthenticated; `POST` had no MIME/size/SSRF checks | Added RBAC on `GET`/`POST`/`DELETE`, MIME allowlist, 5 MB limit, `isSafeExternalUrl` | `tests/security/url.test.ts`, `admin-routes.test.ts` |
| **Users API (`app/api/admin/users/route.ts`, `models/User.ts`)** | Returned `password` hashes; no `select: false` | Added `select: false` on `User.password` and explicit `-password -tokenVersion` projection | `tsc`, `tests/auth/admin-routes.test.ts` |
| **Privilege Escalation (`app/api/admin/users/[id]/route.ts`)** | No role-assignment hierarchy check | Enforced `canAssignRole`: regular `admin` cannot assign `admin` or `owner` | `tests/security/rbac.test.ts`, `admin-cms-and-ai.test.ts` |
| **Legacy `downloadLinks`** | Publicly exposed in `GET /api/movies/[slug]` | Stripped `-downloadLinks` in `GET /api/movies/[slug]`; transitioned UI to rights-aware `streamingLinks` | `tests/api/movies-and-collections.test.ts` |
