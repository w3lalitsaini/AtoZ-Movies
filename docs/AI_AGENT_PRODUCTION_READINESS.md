# AI Agent System — Production Readiness & Architecture

**Date:** 2026-12-13  
**Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`

---

## 1. Queue & Worker Architecture

- **Queue (`lib/ai/queue.ts`):**
  - Queue name: `agent-tasks` backed by `IORedis` (`REDIS_URL`).
  - Lazy connection initialization (`lazyConnect: true`, `enableOfflineQueue: false`, bounded retry strategy) prevents Next.js builds or serverless cold starts from hanging when Redis is unavailable.
  - Default job options: `attempts: 3`, exponential backoff (`delay: 2000ms`), `removeOnComplete: { count: 200 }`, `removeOnFail: { count: 200 }`.
  - Duplicate protection: `buildDeterministicJobId()` generates deterministic `jobId`s and checks for active/waiting/delayed duplicates before enqueuing.
- **Worker (`lib/ai/worker.ts` & `jobs/agent-worker.ts`):**
  - Instantiates a BullMQ `Worker` with `concurrency: 2`, `lockDuration: 120_000`, and a per-job `90_000ms` timeout guard.
  - Handles `completed`, `failed`, `stalled`, and `error` events, updating `AIJob` (`status: "running" | "completed" | "failed"`) and `AgentLog` (`status: "success" | "fail"`).
  - Supports graceful shutdown via `shutdownAgentWorker(worker)` on `SIGINT`/`SIGTERM`.

---

## 2. Agent Activation & Security Controls

- `lib/ai/activation.ts` provides `getAgentConfig()`, `isAgentEnabledInConfig()`, and `assertAgentEnabled(agentName)`.
- `lib/ai/agents/manager.ts`, `lib/ai/worker.ts`, and `app/api/admin/agent/create-manual/route.ts` check `AgentConfig.systemEnabled` **and** `AgentConfig.activeAgents`.
- `POST /api/admin/agent/create-manual` enforces `requireRole(["admin", "owner"])`, Zod validation, `checkRateLimit` (10 requests / 5 minutes per admin), and `validateContent()` guardrails, saving drafts as `status: "inactive", humanApproved: false`.

---

## 3. Social Distributor (`lib/ai/agents/distributor.ts`)

- Unconfigured providers return `{ status: "not_configured", posted: false }`.
- Configured webhooks enforce `isSafeExternalUrl()` SSRF protection, `redirect: "manual"`, and up to 2 attempts.

---

## 4. Deployment & Verification Status

- **Serverless vs. Persistent Worker:** Deploy `jobs/agent-worker.ts` on a persistent Node process (Railway/Render/Fly.io) if using `mode: "async"` or cron queuing; otherwise `mode: "sync"` executes synchronously on Vercel. Note that `tsx` should be installed (`npm install -D tsx` or compiled to JS) on the worker host.
- **Verification Gap:** All 53 unit/mocked tests pass, but live staging Redis/MongoDB/TMDB/Groq execution is **BLOCKED** until `.env.staging` is provisioned.
