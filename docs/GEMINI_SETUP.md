# Google Gemini Developer API Setup Guide

**SDK:** `@google/genai`  
**Implementation:** `lib/ai/gemini.ts` & `lib/ai/provider.ts`

---

## 1. Environment Variables

- `GEMINI_API_KEY`: Server-side API key from Google AI Studio (`https://aistudio.google.com/`). Never prefix with `NEXT_PUBLIC_`.
- `GEMINI_MODEL`: Configurable model ID (default: `gemini-2.5-flash`).

> **Note:** A Google AI Pro consumer subscription does **not** cover Developer API billing or quotas. The application uses `GEMINI_API_KEY` and its configured free-tier API quota.

---

## 2. Error Handling & Quota Behavior

- **Missing Key:** `isGeminiConfigured()` returns `false` and `generateWithGemini()` throws `GeminiNotConfiguredError` (wrapped as `NonRetriableError` in Inngest).
- **Rate Limits / Quota (`429` / `RESOURCE_EXHAUSTED`):** Throws `GeminiQuotaError` (retryable with Inngest backoff; `concurrency: { limit: 1 }` prevents burst exhaustion).
- **Timeouts / 5xx:** Enforces a `45,000ms` timeout and throws `GeminiTransientError` for automatic Inngest retry.
- **Token Usage:** Records `promptTokens`, `completionTokens`, and `totalTokens` on `AIJob.usage`.
