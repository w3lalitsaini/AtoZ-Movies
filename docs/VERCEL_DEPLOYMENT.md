# Vercel Free-Tier Deployment Guide (Hobby + Atlas + Inngest + Gemini)

**Target Stack:**
- **Frontend & API:** Vercel Hobby (`Next.js 16`)
- **Database:** MongoDB Atlas Free (`M0`)
- **Background Jobs:** Inngest Cloud Free (`/api/inngest`)
- **AI:** Google Gemini Developer API (`@google/genai`)
- **Media:** Cloudinary Free

No Render service, no persistent Node worker, and no Redis instance are required.

---

## 1. Vercel Project Setup

1. Import `w3lalitsaini/AtoZ-Movies` in Vercel.
2. Configure **Preview (Staging)** and **Production** environment variables separately:
   - `MONGODB_URI` (separate Atlas databases for Staging vs Production)
   - `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `SITE_URL`
   - `INNGEST_EVENT_KEY`, `INNGEST_SIGNING_KEY`
   - `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`
   - `TMDB_API_KEY`, `CLOUDINARY_*`, `SMTP_*`, `AGENT_SECRET`

---

## 2. Inngest Cloud Registration

1. Create an Inngest Cloud account (Free tier) and separate apps/environments for **Preview (Staging)** and **Production**.
2. In Inngest Dashboard → **Apps → Sync New App**, enter:
   - Staging: `https://<your-vercel-preview-domain>/api/inngest`
   - Production: `https://<your-production-domain>/api/inngest`
3. Verify that `ai-agent-draft-pipeline` appears in Inngest Functions listening to `ai/agent.requested`.

---

## 3. Troubleshooting

- **Inngest Sync Fails (`401` / `403`):** Check that `INNGEST_SIGNING_KEY` matches the Inngest environment and Vercel Deployment Protection is disabled or bypassed for `/api/inngest`.
- **Jobs Stuck in `enqueue_failed`:** Verify `INNGEST_EVENT_KEY` is set, then click **Retry** (`POST /api/admin/ai/jobs/retry`) in Admin AI Jobs.
- **Vercel Function Timeout:** Vercel Hobby has a 10s–60s serverless timeout; Inngest durable steps split research, generation, and DB persistence into separate step invocations.
