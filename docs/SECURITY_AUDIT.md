# Security Audit

## 1. Critical Vulnerabilities

1. **Unauthenticated Admin AI Endpoints** (`app/api/admin/agent/config`, `create-manual`, `health`, `logs`, `replay`, `stats`):
   - Zero `getServerSession` or role checks.
   - `POST /api/admin/agent/config` performs raw `$set: body` mass assignment.
   - `POST /api/admin/agent/create-manual` allows unauthenticated AI generation and `Movie` DB writes.
   - `GET /api/admin/agent/health` and `GET /api/admin/agent/logs` expose internal infrastructure status and live Redis logs.
2. **Hardcoded SMTP Credentials** (`app/api/auth/send-otp/route.ts:33-36`):
   - Gmail username and app password are committed in source code. Must be moved to environment variables immediately and the exposed password rotated by the owner.
3. **Authentication & OTP Weaknesses**:
   - `lib/auth.ts:24-34`: `authorize()` does not verify `user.isVerified === true`.
   - `lib/auth.ts:27`: Leaks `"Account has been banned"` vs `"Invalid email or password"`.
   - `lib/auth.ts:71-74`: 30-day JWT does not re-check `isBanned` or `role` changes.
   - `app/api/auth/register/route.ts:63`: Returns full `user` object including bcrypt `password` hash.
   - `app/api/auth/register`, `app/api/users/register`, `app/api/auth/reset-password`: None check `otpRecord.expiresAt > new Date()`. `models/OTP.ts:12` uses `expires: "5m"` on `expiresAt`, extending validity to ~10 minutes.
   - No rate limiting or attempt counters on OTP sending or verification (`send-otp`, `register`, `reset-password`), enabling 6-digit brute-force and email bombing.
   - `models/User.ts:23` `minlength: 6` validates the 60-char bcrypt hash, not the plaintext password; routes accept 1-char passwords.
4. **Password Hash Exposure in Admin Users API** (`app/api/admin/users/route.ts:21`):
   - `User.find().lean()` returns `password` hashes.
   - `models/User.ts:23` lacks `select: false`.
5. **Fail-Open Cron Endpoint** (`app/api/cron/agent-run/route.ts:13-15`):
   - `if (process.env.AGENT_SECRET && ...)` allows unauthenticated execution when `AGENT_SECRET` is unset.

## 2. High Vulnerabilities

1. **Missing Server-Side Middleware (`middleware.ts` / `proxy.ts`)**:
   - Admin UI (`app/admin/layout.tsx`) relies solely on client-side `useSession()` redirect.
2. **Unauthenticated Media Listing & Unvalidated Uploads** (`app/api/upload/route.ts`):
   - `GET /api/upload` has no auth check (exposes all `Media` records).
   - `POST /api/upload` lacks MIME type allowlist, file size limit, and URL/SSRF validation.
3. **Mass Assignment in Content APIs**:
   - `POST /api/movies`, `PUT /api/movies/[slug]`, `POST /api/blog`, `PUT /api/blog/[slug]` pass raw request JSON directly to Mongoose `create`/`findOneAndUpdate`.
4. **Raw Error Message Leakage**:
   - Multiple routes (`app/api/upload/route.ts:69`, `app/api/admin/movies/generate/route.ts:85`, `app/api/admin/agent/*`, `app/api/cron/agent-run/route.ts:39`) return `error.message` to clients.

## 3. Medium Vulnerabilities

1. **Unvalidated URLs & `iframe` Sources**:
   - `app/movies/[slug]/page.tsx:429-434` renders `<iframe src={movie.trailerUrl}>` without domain/protocol allowlist.
   - `components/movies/DelayedDownload.tsx:80-85` renders `<a href={link.url}>` without `http(s):` validation or `rel="noopener noreferrer"`.
2. **Unbounded Query Parameters & Type Coercion**:
   - Missing `limit` caps (DoS via `?limit=100000`), negative `skip` on `?page=0`, unvalidated `sort` strings, `NaN` from `parseInt`/`parseFloat`, and `.toLowerCase()` crashes on non-string JSON inputs (`newsletter`, `register`, `send-otp`).
3. **No Audit Logging for Admin Actions**:
   - Role changes, bans, movie/blog deletions, and moderation decisions have no dedicated `AuditLog` trail.
