# AtoZ Movies — Backend API

Production REST API (`/api/v1`) for AtoZ Movies, built with Node.js, Express.js, MongoDB, Mongoose, JWT HTTP-only cookies, Cloudinary, Brevo/Nodemailer, and optional Gemini metadata enrichment.

## Tech Stack

- **Runtime:** Node.js LTS (ES Modules)
- **Framework:** Express.js 4
- **Database:** MongoDB Atlas + Mongoose 8
- **Auth & Security:** JWT (`accessToken` + `refreshToken` HTTP-only cookies), `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `zod`
- **Media:** Cloudinary + Multer (MIME & 5 MB size validation)
- **Email:** Brevo HTTPS API (`BREVO_API_KEY`) with Nodemailer SMTP fallback
- **AI (Optional):** Google Gemini Developer API (`@google/genai`) for admin-triggered movie metadata generation

## Folder Structure

```text
backend/
├── .github/workflows/ci.yml
├── src/
│   ├── config/        # env, MongoDB connection, Cloudinary setup
│   ├── controllers/   # auth, user, movie, genre, blog, comment, newsletter, upload, admin
│   ├── middleware/    # authenticate, authorize, validate, rateLimit, errorHandler
│   ├── models/        # Mongoose schemas preserving existing collections
│   ├── routes/        # /api/v1/* Express routers
│   ├── services/      # auth, email, audit
│   ├── templates/     # OTP email HTML template
│   ├── utils/         # ApiError, asyncHandler, slugify
│   ├── validators/    # Zod request schemas
│   └── app.js
├── tests/             # Vitest + Supertest API tests
├── server.js
├── .env.example
└── package.json
```

## Installation

```bash
npm install
cp .env.example .env
npm run dev
```

## Environment Variables

Configure these in `.env` locally or in **Render Dashboard → Environment** (never commit `.env`):

| Variable | Purpose |
| :--- | :--- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | Server port (default `5000`) |
| `CLIENT_URL` | Allowed CORS frontend origin (e.g. `https://your-app.vercel.app`) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Secret for 15m access token |
| `JWT_REFRESH_SECRET` | Secret for 7d refresh token |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `BREVO_API_KEY` | Brevo REST API key (preferred on cloud hosts) |
| `BREVO_SENDER_EMAIL` | Verified sender email in Brevo |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM` | Optional SMTP fallback |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional Gemini key for admin metadata fill |

## MongoDB Configuration

- Uses Mongoose pooling (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`).
- Preserves all existing collections (`users`, `movies`, `categories`, `blogs`, `blogcomments`, `reviews`, `newsletters`, `otps`, `media`, `sitesettings`, `auditlogs`, `watchhistories`).
- Ensure Render's outbound IPs (or `0.0.0.0/0` with strong credentials) are allowed in MongoDB Atlas Network Access.

## Cloudinary & Email Configuration

- **Cloudinary:** Server-side signed/streamed uploads via `POST /api/v1/uploads` (admin/moderator only) with automatic `quality: "auto", fetch_format: "auto"` and deletion cleanup via `DELETE /api/v1/uploads/:id`.
- **Email:** Uses Brevo HTTPS API (`https://api.brevo.com/v3/smtp/email`) when `BREVO_API_KEY` is set; falls back to Nodemailer SMTP otherwise.

## API Endpoints (`/api/v1`)

- `GET /api/v1/health` (and `GET /health`) — Health check
- `POST /api/v1/auth/*` — `send-otp`, `register`, `verify-otp`, `login`, `logout`, `refresh`, `reset-password`, `GET /me`
- `GET /api/v1/movies`, `GET /api/v1/movies/suggestions`, `GET /api/v1/movies/:slug`
- `GET /api/v1/genres`
- `GET /api/v1/blogs`, `GET /api/v1/blogs/:slug`
- `GET/POST/DELETE /api/v1/comments/movie/*`, `/api/v1/comments/blog/*`
- `POST /api/v1/newsletter/subscribe`, `/unsubscribe`
- `GET/PUT/POST /api/v1/users/*` — Profile, password, favorites, watchlist, reviews, history
- `GET/POST/DELETE /api/v1/uploads/*`
- `/api/v1/admin/*` — Dashboard, Movies CRUD + Gemini generate, Categories, Blogs, Moderation, Users, Newsletter, Settings

## Authentication & Security

- Passwords hashed with `bcryptjs` (cost 12); OTPs hashed (cost 10) with 5-minute TTL and 5-attempt lockout.
- `isVerified` and `isBanned` enforced on login; `tokenVersion` incremented on password change/reset/ban.
- `helmet()`, strict `cors({ origin: CLIENT_URL, credentials: true })`, `express-rate-limit`, and Zod input validation.

## Testing

```bash
node --check server.js
npm test
```

## Render Deployment

1. Create a **Web Service** on Render connected to `w3lalitsaini/AtoZ-Movies-Backend` (`main` branch).
2. **Build Command:** `npm ci`
3. **Start Command:** `npm start`
4. **Health Check Path:** `/api/v1/health`
5. Add all production environment variables in Render Dashboard (`NODE_ENV=production`, `CLIENT_URL=https://<your-vercel-domain>`).
