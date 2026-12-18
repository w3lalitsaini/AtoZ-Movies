# AtoZ Movies — API Documentation (`/api/v1`)

**Backend Base URL:** `https://atoz-movies-backend.onrender.com/api/v1`

## Health
- `GET /health` & `GET /api/v1/health` — Returns service status, `version: "v1"`, `uptimeSeconds`, and `database` connection state.

## Authentication (`/api/v1/auth`)
- `POST /send-otp` — Rate-limited (5 / 5 min). Sends 6-digit OTP via Brevo API (or Nodemailer fallback). Validates password strength on `register`.
- `POST /register` — Verifies OTP, creates verified `User`, sets HTTP-only `accessToken` (15m) & `refreshToken` (7d) cookies.
- `POST /verify-otp` — Verifies existing unverified account (`isVerified: true`). Returns `404` if account does not exist.
- `POST /login` — Enforces `isVerified` and `!isBanned`, sets HTTP-only JWT cookies.
- `POST /logout` — Clears auth cookies.
- `POST /refresh` — Validates `refreshToken` cookie and `tokenVersion`, rotates cookies.
- `POST /reset-password` — Verifies OTP, hashes new password, increments `tokenVersion`.
- `GET /me` — Returns authenticated user (`req.user`).

## Public Content
- `GET /movies` — Search (`q`), filters (`category`, `genre`, `language`, `year`, `minRating`, `mediaType`, `featured`, `trending`, `topRated`), `sort`, `page`, `limit` (max 50).
- `GET /movies/suggestions?q=` — Title autocomplete (max 6).
- `GET /movies/:slug` — Increments `views` and returns movie + up to 6 related movies.
- `GET /genres` — Active categories + aggregated genre counts.
- `GET /blogs` & `GET /blogs/:slug` — Published articles + related posts.

## User & Engagement (Authenticated)
- `GET /users/profile`, `PUT /users/profile`, `PUT /users/password`
- `POST /users/favorites/:movieId`, `POST /users/watchlist/:movieId`
- `GET /users/reviews`, `GET /users/history`, `POST /users/history/:movieId`
- `GET /comments/movie/:movieId`, `POST /comments/movie`, `PUT /comments/movie/:id`, `POST /comments/movie/:id/like`, `POST /comments/movie/:id/report`, `DELETE /comments/movie/:id`
- `GET /comments/blog/:blogId`, `POST /comments/blog`, `PUT /comments/blog/:id`, `DELETE /comments/blog/:id`
- `POST /newsletter/subscribe`, `POST /newsletter/unsubscribe`

## Admin & Media (`/api/v1/admin`, `/api/v1/uploads`)
- `GET /admin/dashboard`, `GET /admin/audit-logs`, `GET/PUT /admin/settings`
- `GET/POST /admin/movies`, `POST /admin/movies/generate` (Gemini), `PUT/DELETE /admin/movies/:id`
- `GET/POST /admin/categories`, `PUT/DELETE /admin/categories/:id`
- `GET/POST /admin/blogs`, `PUT/DELETE /admin/blogs/:id`
- `GET /admin/reviews`, `PATCH /admin/reviews/:id`, `PATCH /admin/comments/:id`
- `GET /admin/users`, `PATCH /admin/users/:id`
- `GET /admin/newsletter`, `GET /admin/newsletter/export` (CSV)
- `GET/POST /uploads`, `DELETE /uploads/:id` (Cloudinary, MIME + magic-byte validated)
