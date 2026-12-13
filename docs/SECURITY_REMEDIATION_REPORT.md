# Security Remediation Report

**Date:** 2026-12-13  
**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`

---

## 1. Exposed SMTP Credentials & Mandatory Rotation Instructions

- **Issue:** A Gmail username and App Password were previously hardcoded in `app/api/auth/send-otp/route.ts` (present in historical commit `0eaa78b`).
- **Code Remediation:** `app/api/auth/send-otp/route.ts` now delegates to `services/auth.service.ts`, which reads `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` exclusively from `process.env`.
- **Mandatory Manual Rotation Steps (Not Yet Confirmed Complete):**
  1. Sign in to the Google Account associated with the old SMTP sender.
  2. Open **Google Account → Security → 2-Step Verification → App passwords**.
  3. Locate and **Revoke / Delete** the previously exposed App Password immediately.
  4. For staging and production, either generate a brand-new App Password or switch to a dedicated transactional SMTP provider (e.g., Brevo `smtp-relay.brevo.com`).
  5. Update `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` in `.env.staging` and Vercel environment settings (never commit `.env*` files).

---

## 2. Summary of Hardened Controls

| Area | Remediation Applied |
| :--- | :--- |
| **Auth & OTP** | `isVerified` enforced on login; password verified before account flags; explicit `expiresAt` check; 5-attempt lockout; post-success OTP deletion; strong password Zod schema; `tokenVersion` invalidation on reset/password change. |
| **RBAC & Middleware** | `middleware.ts` protects `/admin/*`, `/api/admin/*`, `/user/*`; centralized `requireRole` and `canAssignRole` across all admin, blog, review, upload, and AI routes. |
| **Rate Limiting** | Sliding-window rate limiting on `send-otp`, `register`, `reset-password`, `newsletter`, and `POST /api/admin/agent/create-manual`. |
| **SSRF & Redirects** | `isSafeExternalUrl` blocks private/localhost/metadata IPs and unsafe schemes; `lib/ai/agents/distributor.ts` enforces `redirect: "manual"`. |
| **Data Exposure** | `User.password` has `select: false`; `-password` enforced on `/api/admin/users`; legacy `downloadLinks` stripped from `/api/movies/[slug]`. |
