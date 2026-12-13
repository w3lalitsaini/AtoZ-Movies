# AtoZ Movies — Baseline Audit Report (Phase 0)

**Date:** 2026-12-13  
**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`  
**Stack:** Next.js 16.1.6 (App Router), React 19.2.3, TypeScript 5, MongoDB + Mongoose 9.3.0, NextAuth 4.24.13, Tailwind CSS v4, Cloudinary 2.9.0, `@upstash/redis` 1.37.0, `ioredis` 5.10.1, BullMQ 5.71.0, `groq-sdk` 1.1.1, Nodemailer 7.0.13, Recharts 3.8.0.

---

## 1. Executive Summary

AtoZ Movies is an existing Next.js App Router application (package name `cineverse`) with real MongoDB persistence for movies, blogs, reviews, users, OTPs, media, and newsletter subscribers. However, the baseline audit reveals **critical security vulnerabilities**, **broken or unimplemented admin/AI controls**, **missing server-side SEO metadata**, and **unbounded/client-waterfall data fetching**.

### Baseline Automated Checks
| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | **PASS (0 errors)** | Exited with code 0. |
| ESLint | `npm run lint` | **FAIL (241 problems)** | 139 errors (`@typescript-eslint/no-explicit-any`, `react/no-unescaped-entities`, `no-require-imports`) + 102 warnings (`no-unused-vars`). |
| Automated Tests | None configured | **MISSING** | No unit, integration, or E2E test suite exists in `package.json`. |
| Production Build | Not run in Phase 0 | **NEEDS VERIFICATION** | Deferred until lint/code fixes or Phase 1 baseline verification. |

---

## 2. Classification of Key Findings

### Critical
1. **Unauthenticated Admin AI Endpoints (`app/api/admin/agent/*`)**: `config`, `create-manual`, `health`, `logs`, `replay`, and `stats` have **zero** session or role checks. Anyone can overwrite `AgentConfig` (`$set: body` mass assignment), trigger AI movie creation/publishing, or stream live Redis logs.
2. **Hardcoded SMTP Credentials in Source (`app/api/auth/send-otp/route.ts:33-36`)**: Gmail user and app password are hardcoded in plain text in source code.
3. **Authentication & OTP Bypass Risks (`lib/auth.ts`, `models/OTP.ts`, `app/api/auth/*`, `app/api/users/register`)**:
   - `lib/auth.ts` `authorize()` does not check `user.isVerified` — unverified users can log in.
   - OTP expiry (`expiresAt`) is never checked in application logic; `models/OTP.ts:12` sets `{ expires: "5m" }` on `expiresAt`, which keeps OTPs alive for ~10 minutes.
   - No OTP attempt limits or rate limiting on `send-otp`, `register`, or `reset-password`.
   - Password minimum length (`minlength: 6` in `models/User.ts:23`) is validated on the 60-character bcrypt hash, not the plaintext password.
   - `app/api/auth/register/route.ts:63` returns the full `user` document including the bcrypt `password` hash.
4. **Password Hash Exposure in Admin Users API (`app/api/admin/users/route.ts:21`)**: `User.find().lean()` does not exclude `-password`.
5. **Fail-Open Cron Endpoint (`app/api/cron/agent-run/route.ts:13-15`)**: If `AGENT_SECRET` is unset/empty, unauthenticated requests execute the cron handler.
6. **AI Auto-Publishing Without Human Approval (`lib/ai/agents/publisher.ts`, `app/api/admin/agent/create-manual/route.ts`)**: AI directly upserts `Movie` records as `status: "active"` without human review or calling `validateContent()` from `lib/ai/guardrails.ts`.
7. **Unauthorized / Unvalidated `downloadLinks` Exposure (`app/api/movies/[slug]/route.ts`, `components/movies/DelayedDownload.tsx`)**: `GET /api/movies/[slug]` returns full `downloadLinks` immediately; the 15-second countdown is purely client-side UI. Links lack rights metadata, URL protocol validation, and `rel="noopener noreferrer"`.

### High
1. **No Server-Side Route Middleware**: `middleware.ts` / `proxy.ts` does not exist. `app/admin/layout.tsx` relies solely on a client-side `useSession()` redirect.
2. **Public Media Listing Without Auth (`app/api/upload/route.ts:75-100`)**: `GET /api/upload` is unauthenticated; `POST /api/upload` has no MIME type, file size, or URL SSRF validation.
3. **`User.password` Lacks `select: false` (`models/User.ts:23`)**: Any unprojected query or `.populate()` risks leaking password hashes.
4. **Dead BullMQ Worker (`lib/ai/queue.ts`)**: `agentQueue` enqueues jobs into Redis, but no `new Worker(...)` exists anywhere in the repo.
5. **Hardcoded Demo Data & Dead Admin Controls**:
   - `app/admin/page.tsx`, `app/admin/analytics/page.tsx`, `app/api/admin/analytics/route.ts`, `app/admin/categories/page.tsx`, `app/admin/agent/components/*`, `app/blog/page.tsx`, `components/home/BlogSection.tsx`, `components/home/MovieCategories.tsx`, `components/home/PopularGenres.tsx`.
   - `app/admin/reviews/page.tsx` and `app/admin/users/page.tsx` have commented-out `fetch()` calls and only mutate local React state.
   - `components/home/NewsletterSection.tsx` is a mock no-op (never calls `/api/newsletter`).
   - `components/movies/MovieCard.tsx` watchlist/favorite buttons do not call any API.
6. **React Rules of Hooks Violation (`components/layout/Header.tsx:62`, `components/layout/Footer.tsx:11-12`)**: Early `return null` on `/admin` routes occurs *before* `useState`/`useEffect` hooks.
7. **Missing SEO Metadata & Dynamic Sitemap**: `movies/[slug]` and `blog/[slug]` are `"use client"` pages with no `generateMetadata`, no canonical URLs, no JSON-LD structured data, and `app/sitemap.ts` only lists 8 static URLs.

### Medium
1. **Duplicate / Overlapping API Routes**: `/api/auth/register` vs `/api/users/register`; `/api/watchlist` vs `/api/users/watchlist` + `/api/users/favorites`.
2. **Unbounded Pagination & Unvalidated Query Params**: `page`, `limit`, `sort`, `year`, `rating` across `/api/movies`, `/api/search`, `/api/reviews`, `/api/blog`, `/api/blog/comments`, `/api/user/reviews`.
3. **Client-Side Fetching Waterfalls & N+1/Extra Queries**: `app/page.tsx` fires 5 client fetches; `movies/[slug]` and `blog/[slug]` fetch sequentially; `POST /api/reviews` loads all reviews into memory to average ratings.
4. **Hardcoded `localhost:3000` & AdSense/GA Fallbacks**: Present in `app/layout.tsx`, `app/sitemap.ts`, `app/robots.ts`, `next.config.ts`, `components/ui/AdUnit.tsx`, `components/movies/DelayedDownload.tsx`.
5. **Leftover `"CineVerse"` Branding**: Found in `package.json`, `lib/cloudinary.ts`, `app/blog/page.tsx`, `components/home/NewsletterSection.tsx`, `manage-admin.cjs`.

### Low
1. **Unused Imports & Lint Debt**: 102 ESLint warnings and 139 ESLint errors.
2. **Root Utility Scripts**: `create-content.mjs`, `manage-admin.cjs`, `test-create.mjs`, `test-register.mjs`, `drop-index.mjs` contain inline schemas, hardcoded localhost URIs, or broken `.js` import paths.
3. **Minor UI Bugs**: `app/movies/[slug]/page.tsx:103-104` appends new review twice to state; `app/user/profile/page.tsx` has unused `form.bio` state and uses `<a>` instead of `<Link>`.

---

## 3. Protection of Existing Data

- Existing MongoDB collections (`users`, `movies`, `blogs`, `blogcomments`, `reviews`, `otps`, `media`, `newsletters`, `agentconfigs`, `agentlogs`, `agentmemories`, `agentusages`, `analytics`, `experiments`, `knowledges`, `revenues`) must be preserved.
- No destructive migrations (`drop`, `deleteMany`, schema-breaking renames) may run without explicit approval and a verified backup.
- Legacy `downloadLinks` on existing `Movie` documents must be preserved in DB while transitioning public delivery to a rights-aware streaming availability model.
