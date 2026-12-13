# Staging Environment Setup Guide — AtoZ Movies

**Purpose:** Provision a completely isolated staging environment before any production deployment.

---

## 1. Isolation Rules

- **Never** point staging at the production `MONGODB_URI`, production Inngest environment, or production Cloudinary folder.
- **Never** copy production `.env` secrets into `.env.staging` or Vercel Preview environment variables.

---

## 2. Required Staging Services (100% Free-Tier)

1. **Staging MongoDB (Atlas Free M0):**
   - Create a separate Atlas database/cluster (e.g., `atoz_movies_staging`) with its own least-privilege database user.
   - Set `MONGODB_URI` in `.env.staging` / Vercel Preview.
2. **Staging Inngest Cloud (Free Tier):**
   - Create a staging Inngest app / branch environment in the Inngest Cloud dashboard.
   - Set `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in `.env.staging` / Vercel Preview.
   - Sync the Vercel Preview `/api/inngest` endpoint in the Inngest dashboard.
   - **No Redis or persistent Node worker is required.**
3. **Staging Google Gemini Developer API (Free Tier):**
   - Create a Gemini API key in Google AI Studio and set `GEMINI_API_KEY` and `GEMINI_MODEL` (default `gemini-2.5-flash`).
4. **Staging Cloudinary:**
   - Use a separate Cloudinary sub-account or staging cloud name (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).
5. **Staging SMTP (Brevo / Dedicated SMTP):**
   - Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` using a sandbox/staging SMTP credential (e.g., Brevo or Mailtrap).
6. **Metadata & Optional Fallback Keys:**
   - Configure staging-scoped `TMDB_API_KEY` and optional `GROQ_API_KEY` fallback.
   - Generate unique 32+ character random values for `NEXTAUTH_SECRET` and `AGENT_SECRET`.

---

## 3. Local Staging Run

1. Copy `.env.staging.example` to `.env.staging` (gitignored) and populate with staging values.
2. Start the Next.js app against staging env and verify:
   - `GET /api/admin/agent/health` (as staging admin)
   - `GET /sitemap.xml` and `GET /robots.txt`
   - Full OTP registration, login, movie CRUD, review moderation, and AI draft approval.
