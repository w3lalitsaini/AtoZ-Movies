# Deployment, Backup & Rollback Guide — AtoZ Movies

**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`

---

## 1. Local Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in required variables:
   - `MONGODB_URI` (local or Atlas staging cluster — never point local dev at production)
   - `NEXTAUTH_SECRET` (`openssl rand -base64 32`)
   - `NEXTAUTH_URL` (`http://localhost:3000`)
   - `SITE_URL` (`http://localhost:3000`)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
3. Install dependencies and run verification:
   ```bash
   npm install
   npm test
   npx tsc --noEmit
   npm run build
   npm run dev
   ```

---

## 2. Staging & Production Setup (Vercel)

1. Import `w3lalitsaini/AtoZ-Movies` in Vercel.
2. Configure **Preview (Staging)** and **Production** environment variables separately:
   - Use a dedicated staging MongoDB database for Preview deployments.
   - Set `SITE_URL` and `NEXTAUTH_URL` to the exact canonical domain (`https://atozmovies.in` in Production).
   - Set `AGENT_SECRET` (32+ random characters) for `/api/cron/agent-run`.
   - Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for distributed rate limiting.
   - Optionally configure `GROQ_API_KEY`, `TMDB_API_KEY`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_ADSENSE_CLIENT`.
3. Deploy to Preview/Staging first, verify all critical flows, then promote or merge to `main` for Production.

---

## 3. Database Backup & Migration Procedure

### Backup Before Any Schema/Data Change
```bash
mongodump --uri="$MONGODB_URI" --archive="backup-$(date +%Y%m%d-%H%M%S).gz" --gzip
```

### Restore From Backup
```bash
mongorestore --uri="$MONGODB_URI" --archive="backup-YYYYMMDD-HHMMSS.gz" --gzip --drop
```

### Migration Rules
- All migrations must be **idempotent** and **backward-compatible**.
- Test every migration against a **staging** snapshot first.
- Never drop collections or delete user/movie data in production without explicit approval and a verified backup.

---

## 4. Background Worker & Cron Notes

- `/api/cron/agent-run` is **fail-closed** and requires `Authorization: Bearer <AGENT_SECRET>`.
- `lib/ai/queue.ts` enqueues BullMQ tasks into `REDIS_URL`; on serverless platforms (Vercel), a persistent BullMQ worker must be hosted separately (e.g., Railway/Render/Fly) if background queue consumption is enabled. Manual AI draft generation via `/api/admin/agent/create-manual` runs synchronously and creates an auditable `AIJob` requiring human approval before publication.

---

## 5. Health Checks

- **Authenticated Admin Health Check**: `GET /api/admin/agent/health` (requires `admin` or `owner` session) reports MongoDB, Redis, and TMDB connectivity and latency.
- **Public Sitemap & Robots**: Verify `GET /sitemap.xml` and `GET /robots.txt` return `200 OK` with the production `SITE_URL`.

---

## 6. Rollback Procedure

1. **Application Rollback (Vercel)**:
   - Open Vercel Dashboard → **Deployments** → select the previous healthy Production deployment → click **Promote to Production** (instant rollback).
2. **Git Rollback**:
   - Revert the offending commit on `main` (`git revert <commit-sha>`) and push.
3. **Database Rollback**:
   - If a migration caused data issues, restore the pre-migration `mongodump` archive to staging first to verify, then restore to production.
