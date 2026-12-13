# SEO & Performance Audit

## 1. SEO Audit

| Area | Current State | Issues |
| :--- | :--- | :--- |
| **Root Metadata (`app/layout.tsx`)** | Defines `metadataBase`, title template, Open Graph | `metadataBase` falls back to `http://localhost:3000` (line 9). |
| **Movie & Blog Detail Metadata** | `app/movies/[slug]/page.tsx` and `app/blog/[slug]/page.tsx` are `"use client"` | **No `generateMetadata`**. `Movie.metaTitle/metaDescription` and `Blog.metaTitle/metaDescription` are never rendered in `<head>`. |
| **Listing & Search Metadata** | `app/movies/page.tsx`, `app/search/page.tsx`, `app/blog/page.tsx` | Missing route-specific titles, descriptions, and `alternates.canonical`. |
| **Canonical URLs** | None defined | Missing `alternates.canonical` across all routes. |
| **Structured Data (JSON-LD)** | None | Missing `Movie`/`TVSeries`, `Article`/`BlogPosting`, `BreadcrumbList`, and `WebSite` schemas. |
| **Sitemap (`app/sitemap.ts`)** | Hardcoded 8 static/query URLs | Does **not** query MongoDB for published `/movies/[slug]` or `/blog/[slug]` pages; falls back to `http://localhost:3000`. |
| **Robots (`app/robots.ts`)** | Disallows `/admin/`, `/api/`, `/user/` | Falls back to `http://localhost:3000` for sitemap URL; `/auth/` should also be disallowed or `noindex`. |
| **Analytics & Ads (`app/layout.tsx`, `AdUnit.tsx`, `DelayedDownload.tsx`)** | Hardcoded GA (`G-KQKT2E0W2C`) & AdSense (`ca-pub-2610891548777436`) fallbacks | Placeholder/hardcoded IDs must be strictly env-driven. |

---

## 2. Performance Audit

| Area | Current State | Impact & Remediation |
| :--- | :--- | :--- |
| **Homepage Client Waterfalls (`app/page.tsx`)** | Fires 5 separate client `fetch()` calls after hydration | Convert data fetching to Server Components with `revalidate` / `unstable_cache` and tag invalidation. |
| **Detail Page Waterfalls (`movies/[slug]`, `blog/[slug]`)** | Sequential client fetches (movie/blog first, then reviews/comments/related) | Fetch initial data on the server (`Server Component`) and pass to interactive client islands. |
| **Unbounded Pagination** | `/api/movies`, `/api/search`, `/api/reviews`, `/api/blog`, `/api/blog/comments`, `/api/user/reviews` | Enforce `page >= 1` and `1 <= limit <= 50` (or `100` max). |
| **Extra DB Queries** | `GET /api/movies/[slug]` & `GET /api/blog/[slug]` run 2 queries to increment `views`; `POST /api/reviews` loads all reviews into memory to average | Use atomic `findOneAndUpdate` or async view tracking; use MongoDB `$avg`/`$count` aggregation for ratings. |
| **Image Optimization** | `<Image fill />` missing `sizes` prop in `HeroSection`, `MovieCategories`, `movies/[slug]`, `blog/*`; `next.config.ts` restricts `remotePatterns` to 7 hosts | Add accurate `sizes` props; review `remotePatterns` for TMDB/Cloudinary/authorized sources. |
| **Fonts (`app/layout.tsx:52-55`)** | External Google Fonts `<link>` | Migrate to `next/font/google` for zero-CLS self-hosted font loading. |
| **Missing DB Indexes** | Missing indexes on `Movie.status`, `Movie.isTopRated`, `Movie.releaseYear`, `Movie.language`, `Review` moderation, `BlogComment`, `Media.createdAt`, `AgentLog.createdAt` | Add compound indexes aligned with query patterns. |
