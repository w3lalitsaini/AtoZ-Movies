# Staging Environment Setup Guide — AtoZ Movies

**Purpose:** Provision a completely isolated staging environment before any production deployment.

---

## 1. Isolation Rules

- **Never** point staging at the production `MONGODB_URI`, production `REDIS_URL`, or production Cloudinary folder.
- **Never** copy production `.env` secrets into `.env.staging` or Vercel Preview environment variables.

---

## 2. Required Staging Services

1. **Staging MongoDB:**
   - Create a separate Atlas database/cluster (e.g., `atoz_movies_staging`) with its own least-privilege database user.
   - Set `MONGODB_URI` in `.env.staging` / Vercel Preview.
2. **Staging Redis (Upstash + BullMQ):**
   - Create a separate Upstash Redis instance for staging.
   - Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (for rate limiting and SSE logs) and `REDIS_URL` (`rediss://...` for BullMQ queue & worker).
3. **Staging Cloudinary:**
   - Use a separate Cloudinary sub-account or staging cloud name (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
4. **Staging SMTP (Brevo / Dedicated SMTP):**
   - Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` using a sandbox/staging SMTP credential (e.g., Brevo or Mailtrap).
5. **AI & Metadata Keys:**
   - Configure staging-scoped `TMDB_API_KEY`, `GROQ_API_KEY`, and optional `GEMINI_API_KEY` / `HUGGINGFACE_API_KEY`.
   - Generate unique 32+ character random values for `NEXTAUTH_SECRET` and `AGENT_SECRET`.

---

## 3. Local Staging Run

1. Copy `.env.staging.example` to `.env.staging` (gitignored) and populate with staging values.
2. Start the Next.js app against staging env and verify:
   - `GET /api/admin/agent/health` (as staging admin)
   - `GET /sitemap.xml` and `GET /robots.txt`
   - Full OTP registration, login, movie CRUD, review moderation, and AI draft approval.
