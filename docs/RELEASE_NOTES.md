# Release Notes — AtoZ Movies Production Hardening & AI Worker

**Date:** 2026-12-13  
**Release Status:** **Staging-Ready (Pending Live Staging Verification — NO-GO for Production)**

## Summary of Changes
- **Security & Authentication:**
  - Server-side `middleware.ts` protecting `/admin/*`, `/api/admin/*`, and `/user/*`.
  - Centralized RBAC (`lib/security/rbac.ts`) with `user < moderator < admin < owner` hierarchy and anti-escalation checks.
  - Hardened OTP lifecycle (`services/auth.service.ts`, `models/OTP.ts`) with explicit expiry, 5-attempt lockout, post-success deletion, env-only SMTP, and strong password validation.
  - Locked down all `/api/admin/agent/*` endpoints, fail-closed `/api/cron/agent-run`, secured `/api/upload`, stripped `User.password` (`select: false`), and added rate limiting to `POST /api/admin/agent/create-manual`.
- **Legal Streaming, Discovery & User Experience:**
  - Stripped legacy `downloadLinks` from public `/api/movies/[slug]` and transitioned UI to rights-aware `streamingLinks`.
  - Added Watch History (`/user/history`), personal data export (`/api/users/export`), password change (`/api/users/password`), review edit/like/report, and Stage A/B Recommendation Engine (`services/recommendation.service.ts`).
- **Admin CMS & AI Worker:**
  - Replaced `DEMO_STATS` and local-only handlers with real MongoDB-backed Categories, Reviews moderation, Users moderation, Analytics, Site Settings, and Audit Logs.
  - Implemented real BullMQ `Worker` (`lib/ai/worker.ts`, `jobs/agent-worker.ts`), lazy `IORedis` queue (`lib/ai/queue.ts`), `AgentConfig.systemEnabled` enforcement (`lib/ai/activation.ts`), human-approved `AIJob` draft workflow, and honest `"not_configured"` + SSRF-safe social distributor (`lib/ai/agents/distributor.ts`).
- **SEO:**
  - Per-route canonical URLs, `generateMetadata`, `WebSite`/`Movie`/`TVSeries`/`Article`/`BreadcrumbList` JSON-LD, dynamic `sitemap.ts`, and `robots.ts`.
