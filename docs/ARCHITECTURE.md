# Target MERN Architecture — AtoZ Movies

## Overview
- **Frontend (`frontend/`):** React 19 + Vite + JavaScript (ESM) + Tailwind CSS v4 (100% Light Mode Only).
- **Backend (`backend/`):** Node.js + Express.js + Mongoose + JWT (HTTP-only cookies) + Zod + Cloudinary + Brevo/Nodemailer.
- **Database:** Existing MongoDB Atlas collections preserved without destructive changes.

## API Versioning (`/api/v1`)
- `/api/v1/auth` — Register, send-otp, verify-otp, login, logout, refresh, forgot-password, reset-password, me
- `/api/v1/users` — Profile, password, favorites, watchlist, history, comments/reviews
- `/api/v1/movies` — Public listing, filters, search, slug detail, related/similar
- `/api/v1/genres` — Genres & categories listing
- `/api/v1/blogs` — Published blogs, slug detail, related posts
- `/api/v1/comments` — Blog comments & movie reviews (create, edit own, delete own)
- `/api/v1/newsletter` — Subscribe, unsubscribe
- `/api/v1/uploads` — Cloudinary signed upload & media deletion (admin)
- `/api/v1/admin` — Dashboard stats, Movies CRUD, Genres/Categories CRUD, Blogs CRUD, Comment/Review moderation, Users & Roles, Newsletter management, Media library, Site Settings, Audit Logs

## Security Boundaries
- `helmet` security headers, strict `cors({ origin: CLIENT_URL, credentials: true })`, `cookie-parser`, `express-rate-limit`.
- JWT access & refresh tokens stored in `httpOnly`, `sameSite` cookies (`secure` in production).
- Server-side `authenticate` and `authorize("admin", "owner", "moderator")` middleware on every protected route.
- Zero secrets in `frontend/.env*` (`VITE_API_BASE_URL` only).
