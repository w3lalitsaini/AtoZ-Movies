# AtoZ Movies — Security Review (Phase 0)

## 1. Strengths Already Implemented
- Production startup fails fast if `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, or `CLIENT_URL` are missing (`backend/src/config/env.js`).
- Passwords hashed with `bcryptjs` (cost 12); OTPs hashed (cost 10) with 5-minute expiry, 5-attempt lockout, and single-use deletion.
- `isVerified` and `isBanned` enforced on login; `tokenVersion` incremented on password change/reset/ban.
- `helmet()`, explicit `CLIENT_URL` CORS allowlist (no wildcard), `express-rate-limit` on API/auth/OTP, `csrfOriginCheck` on cookie-authenticated mutations, `X-Request-Id` header, and image magic-byte validation (`JPEG`, `PNG`, `WEBP`, `AVIF`) on Cloudinary uploads.

## 2. Gaps Identified for Phase 1 & Phase 2 Remediation
1. **Deprecated `multer@1.4.5-lts.2`:** Upgrade to `multer@2.x` to eliminate known CVEs.
2. **OTP Purpose Enforcement:** `verifyOtpRecord()` must verify `otpRecord.purpose` matches the calling flow (`register`, `verify`, `reset-password`).
3. **Health Readiness:** `/api/v1/health` must return `503` when `mongoose.connection.readyState !== 1` so load balancers do not route traffic to a disconnected instance.
4. **ObjectId Param Validation:** Add `validateObjectId` middleware on `:id` / `:movieId` routes to reject malformed IDs cleanly with `400`.
5. **Cross-Site Cookie Note:** Vercel (`atoz-movies.vercel.app`) and Render (`atoz-movies-backend.onrender.com`) are different eTLD+1 domains, requiring `sameSite: "none"; secure: true` in production. If custom domain `api.yourdomain.com` + `yourdomain.com` is adopted later, cookies become first-party.
