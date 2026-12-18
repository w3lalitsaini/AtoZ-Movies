# AtoZ Movies — Complete Repository Audit (Phase 0)

**Date:** 2026-12-18  
**Frontend Repo:** `https://github.com/w3lalitsaini/AtoZ-Movies` (branch `feat/p0-audit-and-stabilization` from `main` @ `00b4e27`)  
**Backend Repo:** `https://github.com/w3lalitsaini/AtoZ-Movies-Backend` (branch `feat/p0-audit-and-stabilization` from `main` @ `7b93f93`)

---

## 1. Current Architecture Overview

- **Frontend (Root of `AtoZ-Movies`):** React 19, Vite 6.2.3, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, TanStack Query v5, Axios (`withCredentials: true`), Zustand (`authStore`, `themeStore`), Lucide React, React Hot Toast, ESLint 10, Vitest, Playwright.
- **Backend (Root of `AtoZ-Movies-Backend`):** Node.js ESM, Express 4.21.2, Mongoose 8.13.2, JWT (`accessToken` + `refreshToken` HTTP-only cookies), `bcryptjs`, Zod, Cloudinary, Brevo HTTPS API + Nodemailer fallback, `@google/genai`, Multer, Helmet, CORS, Express Rate Limit, Morgan, Vitest + Supertest.

---

## 2. Frontend Audit Findings

| Area | Finding | Severity |
| :--- | :--- | :--- |
| **Admin Modularization** | `src/pages/admin/AdminDashboardPage.jsx` is **1,311 lines** in a single component. | Medium (P1) |
| **Unused Dependencies** | `framer-motion`, `react-hook-form`, `@hookform/resolvers`, `zod` are in `package.json` but unused in `src/`. | Low (P1) |
| **Outdated Docs** | `README.md` (L66) and `docs/PROJECT_STATUS.md` (L4) still reference `migration/mern-rebuild` and `frontend/` subdirectory. | Low (P1) |
| **PWA Service Worker** | `public/sw.js` needs clean update notification UX and strict guarantee against caching auth/user responses. | Medium (P2) |
| **SEO / Prerendering** | `src/utils/seo.js` sets dynamic `<meta>`, OG, Twitter, canonical, and JSON-LD client-side; crawlers without JS execution do not see dynamic movie/blog HTML unless prerendered. | Medium (P2) |
| **Local Build Tooling** | `vite build` & `vitest` blocked locally on Windows by Windows Application Control (`rollup.win32-x64-msvc.node`); ESLint (`npm run lint`) runs and passes (0 errors, 1 warning). | Info |

---

## 3. Backend Audit Findings

| Area | Finding | Severity |
| :--- | :--- | :--- |
| **Failing CI Test** | `tests/api.test.js` (`rejects expired OTP on verify-otp`) returns `500` instead of `400` because `auth.service.js` calls `OTP.findOne(...).sort({ _id: -1 })` while `mockOtpFindOne.mockResolvedValue(...)` does not return a chainable `.sort()` method. | **Critical (P0)** |
| **Deprecated Multer** | `multer@1.4.5-lts.2` is deprecated with known vulnerabilities; upgrade to `multer@2.x` required. | **High (P0)** |
| **Health Readiness** | `/api/v1/health` returns `200 OK` even when `mongoose.connection.readyState !== 1`. Readiness should fail (`503`) when DB is disconnected. | **High (P0)** |
| **OTP Purpose Binding** | `verifyOtpRecord()` does not enforce `otpRecord.purpose === expectedPurpose` (e.g., `register` vs `reset-password` vs `verify`). | **High (P0)** |
| **ObjectId & Query Validation** | Params like `:id` / `:movieId` lack explicit `mongoose.Types.ObjectId.isValid()` middleware checks before DB queries. | Medium (P1) |
| **Backend Lint** | No ESLint script configured in `backend/package.json` or `.github/workflows/ci.yml`. | Medium (P0) |
| **MongoDB Collections** | All 12 core collections (`users`, `movies`, `categories`, `blogs`, `blogcomments`, `reviews`, `newsletters`, `otps`, `media`, `sitesettings`, `auditlogs`, `watchhistories`) are preserved and compatible. | Verified |
