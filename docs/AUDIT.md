# Repository Audit — AtoZ Movies MERN Migration

**Branch:** `migration/mern-rebuild` (branched from `main` @ `c6445d7228af621470bf23360137520521931e19`)  
**Scope:** Complete migration from Next.js 16 + NextAuth monolith to separated React + Vite (Light Mode Only) frontend and Node.js + Express.js backend.

---

## 1. Current Architecture Summary

- **Framework:** Next.js 16.1.6 App Router (`app/`), React 19.2.3, TypeScript 5, Tailwind CSS v4.
- **Database:** MongoDB + Mongoose 9.3.0 (`models/`).
- **Auth:** NextAuth 4.24.13 (`lib/auth.ts`) with Credentials provider, bcryptjs, JWT session, `isVerified` + `isBanned` + `tokenVersion` checks, OTP verification via Brevo HTTPS API / Nodemailer (`services/auth.service.ts`).
- **Media:** Cloudinary (`lib/cloudinary.ts`) + `Media` collection.
- **AI:** Optional manual Gemini metadata generation (`lib/ai/gemini.ts`, `@google/genai`).

---

## 2. Database Models & Preserved Collections

| Existing Model | Collection | Status in MERN Backend | Notes |
| :--- | :--- | :--- | :--- |
| `User` | `users` | **Preserve** | Keep `name`, `email`, `password`, `avatar`, `role`, `watchlist`, `favorites`, `isVerified`, `isBanned`, `tokenVersion`, `preferences`, `privacy` |
| `Movie` | `movies` | **Preserve** | Keep `title`, `slug`, `description`, `poster`, `backdrop`, `gallery`, `trailerUrl`, `releaseYear`, `duration`, `rating`, `imdbRating`, `genres`, `language`, `quality`, `category`, `cast`, `director`, `streamingLinks`, `mediaType`, `isTrending`, `isFeatured`, `isTopRated`, `views`, `reviewCount`, `status`, `metaTitle`, `metaDescription`, `humanApproved` |
| `Category` | `categories` | **Preserve** | Used for movie/blog categories & genre taxonomy |
| `Blog` | `blogs` | **Preserve** | Keep `title`, `slug`, `excerpt`, `content`, `featuredImage`, `author`, `tags`, `category`, `status`, `views`, `metaTitle`, `metaDescription`, `canonicalUrl` |
| `BlogComment` | `blogcomments` | **Preserve** | Keep `blog`, `user`, `content`, `isApproved` |
| `Review` | `reviews` | **Preserve** | Keep `movie`, `user`, `rating`, `title`, `content`, `isApproved`, `status`, `likes`, `likedBy`, `reports` |
| `Newsletter` | `newsletters` | **Preserve** | Keep `email`, timestamps |
| `OTP` | `otps` | **Preserve** | Keep `email`, hashed `otp`, `purpose`, `attempts`, `expiresAt` (TTL) |
| `Media` | `media` | **Preserve** | Keep `url`, `name`, `size`, `publicId`, `format` |
| `SiteSettings` | `sitesettings` | **Preserve** | Keep `key: "default"`, branding, social links, SEO defaults, feature flags |
| `AuditLog` | `auditlogs` | **Preserve** | Keep `actorId`, `actorEmail`, `actorRole`, `action`, `targetType`, `targetId`, `metadata`, `ip` |
| `WatchHistory` | `watchhistories` | **Preserve** | Recently viewed tracking |
| `AgentMemory`, `AgentUsage`, `Experiment`, `Knowledge`, `Revenue` | — | **Retire** | Leftover unused AI-agent collections; do not drop in DB, simply omit from new Express models |

---

## 3. Existing Features to Preserve & Upgrade

1. **Movie Discovery:** Home (Hero, Trending, Latest, Bollywood, Hollywood, South Hindi, Top Rated, Genres, Blog, Newsletter), `/movies` (filters, sorting, pagination), `/movies/:slug` (trailer, streaming links, reviews, similar movies), `/search`.
2. **Auth & Security:** Registration with pre-OTP password strength check, 6-digit OTP email via Brevo HTTPS API / Nodemailer, OTP resend cooldown, `/verify` account verification, login, forgot/reset password, JWT access + refresh HTTP-only cookies, RBAC (`user`, `moderator`, `admin`, `owner`), rate limiting, Helmet, CORS.
3. **User Account:** Profile, edit profile, change password, favorites, watchlist, watch history, user reviews/comments.
4. **Blog & Comments:** Public blog listing, `/blog/:slug`, category filter, comments with moderation.
5. **Admin Dashboard:** Overview metrics, Movies CRUD, Genres/Categories CRUD, Blogs CRUD, Comment/Review moderation, Users & Roles management, Newsletter subscribers, Cloudinary Media Library, Site Settings, Audit Logs.
6. **UI Transformation:** **100% Light Mode Only** — remove `next-themes`, all `dark:` classes, and dark backgrounds; use clean white (`#FFFFFF`) and soft neutral (`#F8FAFC` / `#F1F5F9`) surfaces with `#DC2626` cinema red accent.
