# Route and API Inventory

## 1. Frontend App Router Pages

| Route | File | Rendering | Auth Guard | Data Source | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | Server + Client children | Public | Real API (Hero, Trending, Latest, TopRated) + Hardcoded (Categories, Genres, Blog fallback, Newsletter mock) | Partial |
| `/movies` | `app/movies/page.tsx` | Server wrapper + Client | Public | `GET /api/movies` | Working |
| `/movies/[slug]` | `app/movies/[slug]/page.tsx` | Client | Public | `GET /api/movies/[slug]`, `/api/reviews`, `/api/users/me` | Partial (no SSR SEO) |
| `/search` | `app/search/page.tsx` | Server wrapper + Client | Public | `GET /api/search` | Working (no SSR SEO) |
| `/blog` | `app/blog/page.tsx` | Client | Public | `GET /api/blog` + `DEMO_POSTS` fallback | Partial |
| `/blog/[slug]` | `app/blog/[slug]/page.tsx` | Client | Public | `GET /api/blog/[slug]`, `/api/blog/comments` | Partial (no SSR SEO) |
| `/contact`, `/dmca`, `/privacy`, `/terms` | `app/*/page.tsx` | Server | Public | Static JSX | Working |
| `/auth/login`, `/register`, `/reset-password` | `app/auth/*/page.tsx` | Client | Public | NextAuth + `/api/auth/*`, `/api/users/register` | Needs Security Fixes |
| `/user/profile`, `/watchlist`, `/favorites`, `/reviews` | `app/user/*/page.tsx` | Client | Client `useSession` redirect | `/api/users/profile`, `/api/watchlist`, `/api/user/reviews` | Partial |
| `/admin` & `/admin/*` | `app/admin/**/page.tsx` | Client | Client `useSession` redirect only (`app/admin/layout.tsx`) | `/api/admin/*` + many hardcoded mocks | **High Risk** (no server/middleware guard) |

---

## 2. API Route Handlers

| Endpoint | Methods | Auth Check | Input Validation | Notes / Risks |
| :--- | :--- | :--- | :--- | :--- |
| `/api/auth/[...nextauth]` | `GET, POST` | NextAuth | Credentials | `authorize()` skips `isVerified` check; stale 30d JWT on ban/role change. |
| `/api/auth/send-otp` | `POST` | Public | Truthy `email` only | Hardcoded Gmail creds; no rate limit; `randomInt(100000, 999999)` excludes `999999`. |
| `/api/auth/register` | `POST` | Public | Truthy fields only | **Unused duplicate**; leaks `user.password` hash; no OTP expiry check; no password policy. |
| `/api/users/register` | `POST` | Public | Truthy fields only | Used by UI; no OTP expiry check; no password policy; non-atomic OTP delete. |
| `/api/auth/reset-password` | `POST` | Public | Truthy fields only | User enumeration (`404`); no OTP expiry check; no password policy; no rate limit. |
| `/api/movies` | `GET, POST` | `GET` public; `POST` admin | Minimal | Unbounded `page`/`limit`; unvalidated `sort`/`year`; `POST` mass assignment. |
| `/api/movies/[slug]` | `GET, PUT, DELETE` | `GET` public (active); `PUT/DELETE` admin | Minimal | `GET` exposes `downloadLinks`; `PUT` mass assignment. |
| `/api/search` | `GET` | Public | Minimal | Unbounded `page`/`limit`; `NaN` on `year`/`rating`. |
| `/api/reviews` | `GET, POST, DELETE` | `GET` public; `POST` auth; `DELETE` owner/admin | Minimal | `POST` lacks rating bounds; `DELETE` skips movie rating recalc; auto-approves reviews. |
| `/api/user/reviews` | `GET` | Authenticated | None | Unbounded `page`/`limit`. |
| `/api/users/me` | `GET` | Authenticated | None | Returns `watchlist` and `favorites`. |
| `/api/users/profile` | `GET, PUT, DELETE` | Authenticated | `!name` only | `DELETE` leaves orphaned reviews; `PUT` lacks `name` length/type check. |
| `/api/users/watchlist` | `POST` | Authenticated | `!movieId` | No ObjectId/Movie existence check; duplicates `/api/watchlist`. |
| `/api/users/favorites` | `POST` | Authenticated | `!movieId` | No ObjectId/Movie existence check; duplicates `/api/watchlist`. |
| `/api/watchlist` | `GET, POST` | Authenticated | **None** | `POST` missing `!movieId` check; `GET` missing 404 check. |
| `/api/blog` | `GET, POST` | `GET` public (`published`); `POST` admin/mod | Minimal | Unbounded pagination; `POST` mass assignment. |
| `/api/blog/[slug]` | `GET, PUT, DELETE` | `GET` public (`published`); `PUT` admin/mod; `DELETE` admin | Minimal | `PUT` mass assignment. |
| `/api/blog/comments` | `GET, POST` | `GET` public; `POST` auth | Minimal | Unbounded pagination; auto-approves comments. |
| `/api/newsletter` | `POST` | Public | `!email` only | No email format/type validation. |
| `/api/upload` | `GET, POST, DELETE` | `POST/DELETE` admin; **`GET` NONE** | **None** | `GET` public; `POST` lacks MIME/size/SSRF validation; `DELETE` leaks CastError 500. |
| `/api/admin/dashboard` | `GET` | Admin | None | Returns real DB counts + recent items. |
| `/api/admin/analytics` | `GET` | Admin | None | `monthlyData` uses `Math.random()`. |
| `/api/admin/blog` | `GET, POST, PUT, DELETE` | Admin | Minimal | Blog CMS endpoint. |
| `/api/admin/movies/generate` | `POST` | Admin | Minimal | Calls Groq & HuggingFace. |
| `/api/admin/newsletter` | `GET, DELETE` | Admin | Minimal | Subscriber management. |
| `/api/admin/reviews` | `GET, PUT, DELETE` | Admin | Minimal | Wired in API, but UI has commented-out `fetch`. |
| `/api/admin/users` | `GET, PUT, DELETE` | Admin | Minimal | **`GET` leaks `password` hashes**; UI has commented-out `fetch`. |
| `/api/admin/agent/config` | `GET, POST` | **NONE** | **NONE** | **Critical:** Unauthenticated mass assignment (`$set: body`). |
| `/api/admin/agent/create-manual` | `POST` | **NONE** | **NONE** | **Critical:** Unauthenticated AI generation + auto-publish. |
| `/api/admin/agent/health` | `GET` | **NONE** | None | **Critical:** Unauthenticated infra probe. |
| `/api/admin/agent/logs` | `GET` | **NONE** | None | **Critical:** Unauthenticated Redis SSE stream. |
| `/api/admin/agent/replay` | `POST` | **NONE** | None | **Critical:** Unauthenticated replay trigger. |
| `/api/admin/agent/stats` | `GET` | **NONE** | None | **Critical:** Unauthenticated stats; simulated revenue/cost. |
| `/api/cron/agent-run` | `GET` | Fail-open `AGENT_SECRET` | None | Executes unauthenticated if `AGENT_SECRET` unset; missing `connectDB()`. |
