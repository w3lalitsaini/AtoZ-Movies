# Compatibility Matrix

This matrix documents how existing data, routes, and integrations must remain compatible during the transformation.

| Asset / Interface | Current Shape / Behavior | Target Shape / Behavior | Compatibility Strategy |
| :--- | :--- | :--- | :--- |
| **MongoDB `users` collection** | `name`, `email`, `password` (bcrypt), `avatar`, `role` (`user\|admin\|moderator`), `watchlist[]`, `favorites[]`, `isVerified`, `isBanned`, `banReason`, `bio` | Add optional fields (`preferences`, `privacy`, `lastLoginAt`, `deletionRequestedAt`), add `select: false` on `password` | **100% backward-compatible.** All new fields optional with safe defaults. Existing verified users remain able to log in; unverified users must verify via OTP. |
| **MongoDB `movies` collection** | `downloadLinks: [{ quality, size, url }]`, `status: "active"\|"inactive"`, `category` enum, `slug` | Add optional `streamingLinks: [{ provider, url, territory, availabilityType, verifiedAt, rightsNotes, isActive }]`, `mediaType` (`movie\|series`), `humanApproved` | **Preserve existing `movies` documents.** Never expose unverified `downloadLinks` publicly; map/migrate only verified rights-aware links. |
| **MongoDB `reviews` & `blogcomments`** | `isApproved` defaults to `true` | New submissions default to `isApproved: false` (`status: "pending"`), plus `reports[]`, `moderationReason`, `moderatedBy` | Existing approved reviews/comments remain visible (`isApproved: true`). |
| **Auth APIs (`/api/auth/register` & `/api/users/register`)** | UI calls `/api/users/register`; `/api/auth/register` is an unused duplicate | Unified registration service backing `/api/users/register` (and keep `/api/auth/register` as thin alias or deprecated wrapper without password leak) | Preserves existing client callers while closing security holes. |
| **Watchlist APIs (`/api/watchlist` & `/api/users/watchlist`, `/api/users/favorites`)** | Overlapping endpoints | Unified watchlist/favorites service; all 3 routes delegate to validated service | Preserves existing frontend and external callers. |
| **Public URLs (`/movies/[slug]`, `/blog/[slug]`, `/movies`, `/search`, `/blog`)** | Stable URL patterns | Same URL patterns, upgraded to Server Components with `generateMetadata` and JSON-LD | Zero broken links or SEO redirect loss. |
| **Admin Routes (`/admin/*`)** | Client-guarded routes | Server-enforced middleware + layout guard + role checks (`admin`, `moderator`, `owner`) | Existing admin accounts (`role: "admin"`) continue working seamlessly. |
| **BullMQ (`lib/ai/queue.ts`)** | `Queue("agent-tasks")` with no worker | Synchronous/bounded Vercel-compatible execution or documented external worker | Prevents silent dropped jobs on serverless deployments. |
