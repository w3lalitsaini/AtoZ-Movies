import { describe, it, expect, beforeEach } from "vitest";
import { checkRateLimit, resetMemoryRateLimiter } from "@/lib/security/rate-limit";

describe("Rate limiter (in-memory fallback)", () => {
  beforeEach(() => {
    resetMemoryRateLimiter();
  });

  it("allows requests up to limit and blocks subsequent ones", async () => {
    const cfg = { keyPrefix: "test-otp", limit: 3, windowSeconds: 60 };

    const r1 = await checkRateLimit("user@example.com", cfg);
    const r2 = await checkRateLimit("user@example.com", cfg);
    const r3 = await checkRateLimit("user@example.com", cfg);
    const r4 = await checkRateLimit("user@example.com", cfg);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(true);
    expect(r4.allowed).toBe(false);
    expect(r4.retryAfterSeconds).toBeGreaterThan(0);
  });
});
