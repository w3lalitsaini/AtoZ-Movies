# Staging Verification Report

**Date:** 2026-12-13  
**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`  
**Recommendation:** **NO-GO for Production** until isolated staging integration & browser tests pass and the exposed Gmail App Password is rotated.

---

## 1. Automated Quality Checks Executed (Latest Run)

| Check | Command | Mode | Result | Details |
| :--- | :--- | :--- | :--- | :--- |
| **ESLint** | `npm run lint` | Static | **PASS (0 errors)** | 0 errors, 64 warnings (down from 139 errors, 102 warnings at baseline). Remaining warnings are unused imports and `<img>` previews in admin forms. |
| **Unit & Integration Tests** | `npm test` | Mocked DB/Session/Redis | **PASS (40/40)** | 11 test files, 40 tests passed (Vitest). |
| **TypeScript Check** | `npx tsc --noEmit` | Static | **PASS (0 errors)** | Strict TypeScript compilation succeeded. |
| **Production Build** | `npm run build` | Build | **PASS** | Next.js 16.1.6 Turbopack compiled and generated 70 routes. Note: `ioredis` logs `ECONNREFUSED 127.0.0.1:6379` during build when local Redis is not running (non-fatal). |

---

## 2. Test Coverage Breakdown (Mocked vs. Live Staging)

| Suite | File | Mode | Status |
| :--- | :--- | :--- | :--- |
| RBAC & Role Escalation | `tests/security/rbac.test.ts` | Mocked (`next-auth`) | **PASS (5/5)** |
| URL & SSRF Validation | `tests/security/url.test.ts` | Unit | **PASS (3/3)** |
| Rate Limiter Fallback | `tests/security/rate-limit.test.ts` | Unit (in-memory) | **PASS (1/1)** |
| Auth Schemas & OTP Lifecycle | `tests/auth/auth-service.test.ts` | Mocked Mongoose (`User`, `OTP`) | **PASS (5/5)** |
| Admin/Upload/Cron Auth | `tests/auth/admin-routes.test.ts` | Mocked (`next-auth`, DB) | **PASS (3/3)** |
| Pagination, Sort & Zod Schemas | `tests/api/schemas-and-pagination.test.ts` | Unit | **PASS (4/4)** |
| Movie Rights, Collections & Ratings | `tests/api/movies-and-collections.test.ts` | Mocked Mongoose | **PASS (3/3)** |
| Watch History & Review Actions | `tests/api/history-and-reviews.test.ts` | Mocked Mongoose & Session | **PASS (5/5)** |
| Recommendation Scoring & RBAC | `tests/api/recommendations.test.ts` | Unit + Mocked Session | **PASS (4/4)** |
| Admin CMS, Moderation & AI Drafts | `tests/api/admin-cms-and-ai.test.ts` | Mocked Mongoose & Session | **PASS (4/4)** |
| SEO & JSON-LD Builders | `tests/api/seo.test.ts` | Unit | **PASS (3/3)** |
| **Live Staging Integration** | — | Real MongoDB, SMTP, Cloudinary, Redis | **NOT EXECUTED** |
| **Browser & Responsive E2E** | — | Desktop / Tablet / Mobile | **NOT EXECUTED** |

---

## 3. Why Live Staging & Browser Tests Were Not Executed

- Neither `.env.staging` nor `.env.test` exists in the workspace, and no isolated staging MongoDB, SMTP, or Cloudinary credentials were provided.
- Per the non-negotiable rule *"Never connect tests to the production database"* and *"Use a separate staging MongoDB database and isolated credentials"*, live read/write tests were **not** run against `.env`.

---

## 4. SEO Verification Summary

- Fixed root canonical inheritance bug: moved root `alternates.canonical` from `app/layout.tsx` to `app/page.tsx` and added `app/blog/layout.tsx` with canonical `/blog`.
- Verified unique canonicals and `generateMetadata` on `/`, `/movies`, `/movies/[slug]`, `/blog`, `/blog/[slug]`, and `/search`.
- Verified `lib/seo.ts` omits `AggregateRating` when `reviewCount === 0` (no fabricated ratings).
- Verified `app/sitemap.ts` dynamically queries active `Movie` and published `Blog` records, and `app/robots.ts` disallows `/admin/`, `/api/`, `/user/`, `/auth/`.

---

## 5. Production Deployment Blockers (NO-GO)

1. **Rotate Exposed Gmail App Password** present in git commit `0eaa78b` and configure the rotated credential in staging/production env.
2. **Provision Isolated Staging Services** (`.env.staging` with separate MongoDB database, rotated SMTP, staging Cloudinary folder/account, Upstash Redis) and run live integration tests.
3. **Execute Desktop, Tablet & Mobile Browser Testing** against the live staging deployment.
