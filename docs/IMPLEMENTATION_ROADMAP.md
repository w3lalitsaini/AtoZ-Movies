# Implementation Roadmap

Following Phase 0 (Baseline Audit), implementation will proceed incrementally in verified phases.

## Phase 1: Security, Auth, Middleware & Test Foundation
- Set up Vitest (unit/integration tests) + Playwright (E2E) + fix critical ESLint blockers.
- Add `middleware.ts` for `/admin/*` and `/api/admin/*` server-side protection.
- Create centralized RBAC (`user`, `moderator`, `admin`, `owner`) and input validation (`zod` or strict validators) utilities.
- Fix `lib/auth.ts` (`isVerified` check, generic errors, session freshness), `models/User.ts` (`select: false` on `password`), `models/OTP.ts` (`expires: 0`), and all OTP/auth routes (expiry check, single-use atomic consumption, attempt limits, rate limiting, strong password policy, remove hardcoded Gmail creds).
- Lock down all 6 unauthenticated `/api/admin/agent/*` routes, fix fail-open `/api/cron/agent-run`, secure `/api/upload` (auth + MIME/size/SSRF checks), and strip `password` from `/api/admin/users`.

## Phase 2: Data Integrity, Legal Streaming Model & API Hardening
- Add missing MongoDB indexes (`Movie`, `Review`, `BlogComment`, `Media`, `AgentLog`, `User`).
- Introduce `AuditLog`, `WatchHistory`, `Notification`, and `SiteSettings` models.
- Replace public `downloadLinks` exposure with rights-aware `streamingLinks` model, URL validation, and safe outbound redirect handling.
- Harden all public/user APIs (`/api/movies`, `/api/search`, `/api/reviews`, `/api/watchlist`, `/api/users/*`, `/api/blog/*`, `/api/newsletter`) with bounded pagination, allowlisted sorting, and ownership checks.
- Fix `Header.tsx` and `Footer.tsx` Rules of Hooks bugs and remove `"CineVerse"` branding.

## Phase 3: Premium Movie Discovery & User Account Experience
- Convert homepage (`app/page.tsx`) and detail pages (`movies/[slug]`, `blog/[slug]`) to Server Components with server-side data fetching and revalidation.
- Replace hardcoded `MovieCategories`, `PopularGenres`, `BlogSection` fallback, and mock `NewsletterSection` with real DB-backed components.
- Wire `MovieCard` watchlist/favorite buttons to real APIs.
- Implement `Recently Viewed` (Watch History) with privacy controls and clear-history.
- Complete User Profile, Account Settings (password change, notification/privacy preferences, data export, deletion request), and Review moderation/reporting/helpful-likes.

## Phase 4: Recommendation Engine (Stage A & B)
- Implement `services/recommendation.service.ts` with Stage A (rule-based metadata) and Stage B (interaction signals: views, watchlist, favorites, ratings, searches).
- Add recommendation sections (`Recommended for you`, `Because you liked this`, `Similar movies`, `Trending in your preferred genres/languages`, `Discover something new`) with caching, diversity, and impression/click tracking.
- Add admin inspection/toggle controls for recommendation rules.

## Phase 5: Complete Admin CMS & AI Editorial Workflows
- Remove all `DEMO_STATS`, `mock*` panels, and commented-out handlers in `app/admin/**`.
- Implement real Categories management, Review moderation queue, User management (roles, ban/unban, notes, deletion requests), real Analytics (date filters, comparisons), Media Library, Platform Settings, and Audit Logs.
- Refactor AI workflows (`lib/ai/**`) into explicit, auditable human-in-the-loop drafts (TMDB enrichment preview, AI SEO/blog draft assistant) with job tracking, cost/usage logging, and mandatory human approval before publishing.

## Phase 6: SEO, Performance, E2E Verification & Deployment Docs
- Implement `generateMetadata`, canonical URLs, Open Graph, JSON-LD (`Movie`/`TVSeries`, `Article`, `BreadcrumbList`, `WebSite`), and dynamic `sitemap.ts` / `robots.ts` (removing all `localhost:3000` and hardcoded GA/AdSense fallbacks).
- Optimize images (`sizes`), migrate fonts to `next/font/google`, and verify cache invalidation.
- Run full test suite (unit, integration, E2E), `tsc --noEmit`, `npm run lint`, and `npm run build`.
- Document staging/production setup, backup/migration, and rollback procedures in `DEPLOY.md`.
