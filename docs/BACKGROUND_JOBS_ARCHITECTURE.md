# Background Jobs Architecture (Inngest Cloud Free)

**Date:** 2026-12-14  
**Event:** `ai/agent.requested` (`{ jobId: string }`)  
**Endpoint:** `app/api/inngest/route.ts` (`GET`, `POST`, `PUT`)  
**Function:** `lib/inngest/functions/ai-agent.ts` (`ai-agent-draft-pipeline`)

---

## 1. Architecture Flow

1. Admin triggers `POST /api/admin/agent/create-manual` (`mode: "async"`, default) or Cron triggers `GET /api/cron/agent-run`.
2. API validates RBAC (`admin`/`owner`), rate limit, and `AgentConfig.systemEnabled` + `activeAgents`.
3. API persists `AIJob` in MongoDB **first** with `status: "queued"` and a unique `idempotencyKey`.
4. API sends `{ name: "ai/agent.requested", data: { jobId } }` via `inngest.send(...)` (minimal payload, zero secrets/PII).
5. **Outbox/Failure Recovery:** If `inngest.send` fails, `AIJob` is marked `status: "enqueue_failed"` and can be retried safely via `POST /api/admin/ai/jobs/retry`.
6. Inngest Cloud invokes `/api/inngest` with durable steps:
   - `load-and-claim-job`: Atomic MongoDB transition (`queued`/`enqueue_failed` → `running`, increments `attempts`). Duplicate events for `completed` jobs return idempotently.
   - `check-activation`: Verifies `AgentConfig.systemEnabled` & `activeAgents`; throws `NonRetriableError` if disabled.
   - `research-metadata`: Queries TMDB metadata.
   - `generate-and-optimize`: Calls `generateContentWithMeta()` (Gemini SDK) + `optimizeForSEO()` + `monetizeContent()` + `validateContent()`.
   - `persist-draft`: Saves `Movie` as `status: "inactive", humanApproved: false`, updates `AIJob` (`status: "completed"`, `approvalStatus: "pending"`, `durationMs`, `modelName`, `usage`), and writes `AgentLog`.

---

## 2. Concurrency, Retries & Free-Tier Limits

- **Concurrency:** `concurrency: { limit: 1 }` to stay within Gemini free-tier RPM/TPM limits.
- **Retries:** `retries: 3` on transient failures; `NonRetriableError` on invalid payloads, disabled agents, missing API keys, or guardrail rejections.
- **Human Approval:** No AI-generated draft becomes public until an admin/owner approves it via `PATCH /api/admin/ai/jobs`.
