# REST API v1 Reference — AtoZ Movies Backend

Base URL: `/api/v1`

## Auth (`/api/v1/auth`)
- `POST /send-otp` — Send 6-digit OTP (`email`, `purpose`, optional `password` strength check on `register`). Rate-limited.
- `POST /register` — Verify OTP, create verified user, set HTTP-only `accessToken` + `refreshToken` cookies.
- `POST /verify-otp` — Verify existing unverified account with OTP.
- `POST /login` — Authenticate verified, non-banned user and issue JWT cookies.
- `POST /logout` — Clear auth cookies.
- `POST /refresh` — Rotate `accessToken` + `refreshToken` via refresh cookie.
- `POST /reset-password` — Verify OTP and update password (increments `tokenVersion`).
- `GET /me` — Current authenticated user profile.

## Public Discovery
- `GET /movies` — Search, filter (`category`, `genre`, `language`, `year`, `minRating`, `featured`, `trending`, `topRated`), sort, paginate.
- `GET /movies/suggestions?q=` — Title autocomplete suggestions.
- `GET /movies/:slug` — Movie detail + related movies.
- `GET /genres` — Active categories & aggregated genre counts.
- `GET /blogs` — Published articles (`category`, `tag`, `q`, `page`).
- `GET /blogs/:slug` — Published article detail + related posts.

## User & Engagement
- `GET /users/profile`, `PUT /users/profile`, `PUT /users/password`
- `POST /users/favorites/:movieId`, `POST /users/watchlist/:movieId`
- `GET /users/reviews`, `GET /users/history`
- `GET /comments/movie/:movieId`, `POST /comments/movie`, `DELETE /comments/movie/:id`
- `GET /comments/blog/:blogId`, `POST /comments/blog`, `DELETE /comments/blog/:id`
- `POST /newsletter/subscribe`, `POST /newsletter/unsubscribe`

## Admin & Media (`/api/v1/admin`, `/api/v1/uploads`)
- `GET /admin/dashboard` — Live database metrics & recent audit logs.
- `GET/POST /admin/movies`, `PUT/DELETE /admin/movies/:id`, `POST /admin/movies/generate` (Gemini)
- `GET/POST /admin/categories`, `DELETE /admin/categories/:id`
- `GET/POST /admin/blogs`, `PUT/DELETE /admin/blogs/:id`
- `GET /admin/reviews`, `PATCH /admin/reviews/:id`, `PATCH /admin/comments/:id`
- `GET /admin/users`, `PATCH /admin/users/:id`
- `GET /admin/newsletter`, `GET/PUT /admin/settings`
- `GET/POST /uploads`, `DELETE /uploads/:id` (Cloudinary)
