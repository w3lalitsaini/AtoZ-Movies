# Persistent BullMQ Worker Deployment Guide

**Entrypoint:** `jobs/agent-worker.ts`  
**Queue Logic:** `lib/ai/queue.ts` & `lib/ai/worker.ts`

---

## 1. Architecture Overview

Next.js serverless functions (Vercel) cannot maintain long-lived TCP connections or background BullMQ workers.
- When `POST /api/admin/agent/create-manual` is called with default `mode: "sync"`, it executes inline inside the API request.
- When called with `mode: "async"` or triggered via `GET /api/cron/agent-run`, tasks are enqueued onto `agent-tasks` in Redis (`REDIS_URL`) and processed by `jobs/agent-worker.ts` in a separate persistent Node.js process.

---

## 2. Startup & Graceful Shutdown

- **Command:** `npx tsx jobs/agent-worker.ts` (ensure `tsx` is installed or compile to JS first).
- **Required Environment Variables:** `MONGODB_URI`, `REDIS_URL`, `TMDB_API_KEY`, `GROQ_API_KEY` (plus optional `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`).
- **Graceful Shutdown:** Handles `SIGINT` and `SIGTERM` by calling `shutdownAgentWorker(worker)`, which closes the BullMQ `Worker`, `Queue`, and `IORedis` connection cleanly.

---

## 3. Concurrency, Timeouts & Restart Policy

- **Concurrency:** `2` concurrent jobs per worker instance (`DEFAULT_CONCURRENCY`).
- **Job Timeout:** `90,000 ms` per job (`lockDuration: 120,000 ms`).
- **Retries:** `3` attempts with exponential backoff (`2,000 ms` base delay). Disabled-agent errors throw `UnrecoverableError` to prevent pointless retries.
- **Restart Policy:** Configure your process manager (Railway, Render, Fly.io, systemd, or Docker `restart: unless-stopped`) to restart on non-zero exit with a backoff.

---

## 4. Health Monitoring & Logging

- Worker writes `AIJob` (`queued` → `running` → `completed` / `failed`) and `AgentLog` (`success` / `fail`) records to MongoDB.
- Monitor queue health and Redis connectivity via `GET /api/admin/agent/health` and job status via `GET /api/admin/ai/jobs`.
- Capture stdout/stderr from the worker host for process-level alerts.
