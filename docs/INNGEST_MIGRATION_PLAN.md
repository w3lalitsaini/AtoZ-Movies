# Inngest + Gemini + Vercel Free-Tier Migration Plan

**Date:** 2026-12-14  
**Baseline Commit:** `ea682600086029b6664685b944dc513182d3bc13`

---

## 1. Current Architecture (Before Migration)

- **Queue & Worker:** BullMQ (`agent-tasks` queue in `lib/ai/queue.ts`) + `IORedis` (`REDIS_URL`) + persistent Node worker (`lib/ai/worker.ts`, `jobs/agent-worker.ts`).
- **Producers:** `POST /api/admin/agent/create-manual` (`mode: "async"`) and `GET /api/cron/agent-run`.
- **Realtime Logs / Health:** `app/api/admin/agent/logs/route.ts` and `health/route.ts` used `ioredis`.
- **AI Providers:** `lib/ai/groq.ts` (`groq-sdk`) and raw `fetch` calls to `gemini-2.0-flash` in `manager.ts`, `meta.ts`, `strategy.ts`; `writer.ts` checked `GEMINI_API_KEY` but called Groq.
- **Deployment Limitation:** Requires a permanently running Redis + Node worker host (not compatible with Vercel Hobby free tier alone).

---

## 2. Target Architecture (After Migration)

- **Frontend & API:** Vercel Hobby (Next.js 16 App Router).
- **Database:** MongoDB Atlas Free (`M0`).
- **Background Jobs:** Inngest Cloud Free (`inngest` SDK) via `/api/inngest` route handler and durable steps (`step.run`).
- **AI Generation:** Official Google Gemini Developer API SDK (`@google/genai`) configured via `GEMINI_API_KEY` and `GEMINI_MODEL`, with provider abstraction (`lib/ai/provider.ts`) keeping Groq optional.
- **Media:** Existing Cloudinary integration.
- **Zero Redis Required:** `bullmq` and `ioredis` removed completely; rate limiting (`lib/security/rate-limit.ts`) continues using its built-in in-memory fallback when Upstash env vars are absent.

---

## 3. Migration Mapping

| Component | Before (BullMQ) | After (Inngest + Gemini) |
| :--- | :--- | :--- |
| Queue Producer | `addTask()` in `lib/ai/queue.ts` | `inngest.send({ name: "ai/agent.requested", data: { jobId } })` |
| Worker Process | `jobs/agent-worker.ts` + `lib/ai/worker.ts` | `lib/inngest/functions/ai-agent.ts` served at `app/api/inngest/route.ts` |
| Job State Machine | `queued` → `running` → `completed` / `failed` | Adds `enqueue_failed`, `idempotencyKey`, `attempts`, `durationMs`, `modelUsed`, `tokenUsage`, `lastError` |
| Admin Logs SSE | `ioredis` Pub/Sub (`agent-logs`) | MongoDB `AgentLog` polling/streaming (no Redis needed) |
| AI Writer / Optimizer | `writer.ts` / `optimizer.ts` → Groq | `lib/ai/gemini.ts` (`@google/genai`) via `lib/ai/provider.ts` |

---

## 4. Database Compatibility (`AIJob`, `AgentLog`, `AgentConfig`)

- **Backward-compatible additions to `models/AIJob.ts`:**
  - `idempotencyKey` (unique sparse index) to prevent duplicate job creation/execution.
  - `agentName`, `attempts`, `durationMs`, `provider`, `modelName` (already present), `status` enum extended with `"enqueue_failed"`.
- Existing `AIJob`, `AgentLog`, `AgentConfig`, `Movie`, `Blog`, `User`, and `Review` documents remain 100% compatible without destructive migrations.

---

## 5. Risks & Mitigations

| Risk | Mitigation |
| :--- | :--- |
| **DB-write / Event-publish gap** (MongoDB saves `AIJob`, `inngest.send` fails) | Persist `AIJob` first; if `inngest.send` fails, mark `status: "enqueue_failed"` and expose `POST /api/admin/ai/jobs/retry` for safe admin recovery. |
| **Duplicate Inngest event delivery** | Use Inngest `idempotency` / `jobId` + atomic MongoDB state transition (`findOneAndUpdate` from `queued`/`enqueue_failed` → `running`) so duplicate events are no-ops. |
| **Gemini Free-Tier Quota / Rate Limits** | Set Inngest function `concurrency: { limit: 1 }`, enforce request timeout, classify `429`/quota errors vs permanent validation errors (`NonRetriableError`), and record `tokenUsage`. |
| **Accidental Auto-Publishing** | `publishContent()` continues saving `Movie`/`Blog` as `status: "inactive"`/`"draft"` with `humanApproved: false`. |

---

## 6. Files to Create, Modify & Remove

- **Create:** `lib/inngest/client.ts`, `lib/inngest/events.ts`, `lib/inngest/functions/ai-agent.ts`, `app/api/inngest/route.ts`, `lib/ai/gemini.ts`, `lib/ai/provider.ts`, `app/api/admin/ai/jobs/retry/route.ts`, `docs/BACKGROUND_JOBS_ARCHITECTURE.md`, `docs/GEMINI_SETUP.md`, `docs/VERCEL_DEPLOYMENT.md`.
- **Modify:** `models/AIJob.ts`, `lib/ai/agents/writer.ts`, `lib/ai/agents/optimizer.ts`, `lib/ai/logger.ts`, `app/api/admin/agent/create-manual/route.ts`, `app/api/cron/agent-run/route.ts`, `app/api/admin/agent/health/route.ts`, `app/api/admin/agent/logs/route.ts`, `app/api/admin/ai/jobs/route.ts`, `app/admin/agent/components/*`, `.env.example`, `.env.staging.example`, `package.json`.
- **Remove (Phase 6, after Inngest verified):** `lib/ai/queue.ts`, `lib/ai/worker.ts`, `jobs/agent-worker.ts`, `bullmq` & `ioredis` from `package.json`.

---

## 7. Rollback Plan

1. Revert the Inngest migration commit on `main` (`git revert <commit-sha>`).
2. Re-enable `REDIS_URL` and deploy `jobs/agent-worker.ts` if reverting to BullMQ.
3. All `AIJob` schema additions are additive (`status: "enqueue_failed"`, optional fields), so existing MongoDB records remain readable.
