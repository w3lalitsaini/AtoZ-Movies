import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
const mockAgentConfigFindOne = vi.fn();
const mockAIJobFindOne = vi.fn();
const mockAIJobCreate = vi.fn();
const mockAIJobFindById = vi.fn();
const mockAIJobFindByIdAndUpdate = vi.fn();
const mockAgentLogCreate = vi.fn();
const mockAuditCreate = vi.fn();
const mockInngestSend = vi.fn();
const mockGeminiGenerateContent = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

vi.mock("@/models/AgentConfig", () => ({
  default: {
    findOne: (...args: unknown[]) => mockAgentConfigFindOne(...args),
    create: vi.fn(),
  },
}));
vi.mock("@/models/AIJob", () => ({
  default: {
    findOne: (...args: unknown[]) => mockAIJobFindOne(...args),
    create: (...args: unknown[]) => mockAIJobCreate(...args),
    findById: (...args: unknown[]) => mockAIJobFindById(...args),
    findByIdAndUpdate: (...args: unknown[]) => mockAIJobFindByIdAndUpdate(...args),
  },
}));
vi.mock("@/models/AgentLog", () => ({
  default: {
    create: (...args: unknown[]) => mockAgentLogCreate(...args),
  },
}));
vi.mock("@/models/AuditLog", () => ({
  default: {
    create: (...args: unknown[]) => mockAuditCreate(...args),
  },
}));
vi.mock("@/models/AgentMemory", () => ({
  default: {
    find: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }),
  },
}));
vi.mock("@/models/Analytics", () => ({
  default: {
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }),
    }),
  },
}));
vi.mock("@/models/Revenue", () => ({
  default: {
    find: vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue([]) }),
    }),
  },
}));
vi.mock("@/lib/ai/agents/strategy", () => ({
  generateRoadmap: vi.fn().mockResolvedValue({ focus: "Movies" }),
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = {
      generateContent: (...args: unknown[]) =>
        mockGeminiGenerateContent(...args),
    };
  },
}));

import { inngest } from "@/lib/inngest/client";

import { aiAgentRequestedSchema } from "@/lib/inngest/events";
import { GET as inngestGet, POST as inngestPost, PUT as inngestPut } from "@/app/api/inngest/route";
import { aiAgentFunction } from "@/lib/inngest/functions/ai-agent";
import {
  GeminiNotConfiguredError,
  GeminiQuotaError,
  GeminiTransientError,
  generateWithGemini,
} from "@/lib/ai/gemini";
import { AgentDisabledError, assertAgentEnabled } from "@/lib/ai/activation";
import { decideNextActions } from "@/lib/ai/agents/manager";
import { distributeToSocials } from "@/lib/ai/agents/distributor";
import { POST as postCreateManual } from "@/app/api/admin/agent/create-manual/route";
import { POST as postRetryJob } from "@/app/api/admin/ai/jobs/retry/route";

describe("Inngest + Gemini + Vercel Free-Tier AI Pipeline", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(inngest, "send").mockImplementation((...args: unknown[]) =>
      mockInngestSend(...args)
    );
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
    delete process.env.TWITTER_WEBHOOK_URL;
  });

  it("validates ai/agent.requested event schema", () => {
    expect(aiAgentRequestedSchema.safeParse({ jobId: "job_123" }).success).toBe(true);
    expect(aiAgentRequestedSchema.safeParse({ jobId: "" }).success).toBe(false);
    expect(aiAgentRequestedSchema.safeParse({}).success).toBe(false);
  });

  it("registers Inngest route handlers and aiAgentFunction", () => {
    expect(typeof inngestGet).toBe("function");
    expect(typeof inngestPost).toBe("function");
    expect(typeof inngestPut).toBe("function");
    expect(aiAgentFunction.id()).toContain("ai-agent-draft-pipeline");
  });

  it("persists AIJob before publishing Inngest event and handles event dispatch failure", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "507f1f77bcf86cd799439001", email: "admin@example.com", role: "admin" },
    });
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: true,
      activeAgents: ["manager", "researcher", "writer"],
    });
    mockAIJobFindOne.mockReturnValue({ lean: vi.fn().mockResolvedValue(null) });
    mockAIJobCreate.mockResolvedValue({
      _id: { toString: () => "507f1f77bcf86cd799439099" },
      jobId: "job_abc",
      status: "queued",
    });

    // Event publish failure marks job as enqueue_failed (not lost!)
    mockInngestSend.mockRejectedValueOnce(new Error("Inngest unreachable"));

    const resFail = await postCreateManual(
      new NextRequest("http://localhost:3000/api/admin/agent/create-manual", {
        method: "POST",
        body: JSON.stringify({ title: "Inception", mode: "async" }),
      })
    );
    expect(resFail.status).toBe(503);
    expect(mockAIJobCreate).toHaveBeenCalled();
    expect(mockAIJobFindByIdAndUpdate).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        $set: expect.objectContaining({ status: "enqueue_failed" }),
      })
    );
  });

  it("deduplicates active AIJob submissions by idempotencyKey", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "507f1f77bcf86cd799439001", email: "admin@example.com", role: "admin" },
    });
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: true,
      activeAgents: ["manager", "researcher", "writer"],
    });
    mockAIJobFindOne.mockReturnValue({
      lean: vi.fn().mockResolvedValue({
        _id: "existing-id",
        jobId: "job_existing",
        status: "queued",
      }),
    });

    const res = await postCreateManual(
      new NextRequest("http://localhost:3000/api/admin/agent/create-manual", {
        method: "POST",
        body: JSON.stringify({ title: "Inception", mode: "async" }),
      })
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.deduplicated).toBe(true);
    expect(mockInngestSend).not.toHaveBeenCalled();
  });

  it("retries enqueue_failed / failed AIJobs via /api/admin/ai/jobs/retry and enforces RBAC", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });
    const userRes = await postRetryJob(
      new NextRequest("http://localhost:3000/api/admin/ai/jobs/retry", {
        method: "POST",
        body: JSON.stringify({ id: "507f1f77bcf86cd799439099" }),
      })
    );
    expect(userRes.status).toBe(403);

    mockGetServerSession.mockResolvedValue({
      user: { id: "a1", email: "admin@example.com", role: "admin" },
    });
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: true,
      activeAgents: ["manager", "writer"],
    });
    const saveMock = vi.fn().mockResolvedValue(undefined);
    mockAIJobFindById.mockResolvedValue({
      _id: { toString: () => "507f1f77bcf86cd799439099" },
      jobId: "job_retry_1",
      status: "enqueue_failed",
      errorDetails: "prev error",
      save: saveMock,
    });
    mockInngestSend.mockResolvedValueOnce({ ids: ["evt_1"] });

    const okRes = await postRetryJob(
      new NextRequest("http://localhost:3000/api/admin/ai/jobs/retry", {
        method: "POST",
        body: JSON.stringify({ id: "507f1f77bcf86cd799439099" }),
      })
    );
    expect(okRes.status).toBe(200);
    expect(mockInngestSend).toHaveBeenCalledWith({
      name: "ai/agent.requested",
      data: { jobId: "job_retry_1" },
    });
  });

  it("handles Gemini missing key, quota exhaustion (429), timeout, and valid token usage", async () => {
    await expect(generateWithGemini("Hello")).rejects.toThrow(
      GeminiNotConfiguredError
    );

    process.env.GEMINI_API_KEY = "test-key";
    process.env.GEMINI_MODEL = "gemini-2.5-flash";

    mockGeminiGenerateContent.mockRejectedValueOnce(
      new Error("429 RESOURCE_EXHAUSTED: quota exceeded")
    );
    await expect(generateWithGemini("Hello")).rejects.toThrow(GeminiQuotaError);

    mockGeminiGenerateContent.mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(resolve, 200))
    );
    await expect(
      generateWithGemini("Hello", { timeoutMs: 20 })
    ).rejects.toThrow(GeminiTransientError);

    mockGeminiGenerateContent.mockResolvedValueOnce({
      text: "<h2>Review</h2><p>Great film.</p>",
      usageMetadata: {
        promptTokenCount: 100,
        candidatesTokenCount: 250,
        totalTokenCount: 350,
      },
    });
    const result = await generateWithGemini("Write review");
    expect(result.model).toBe("gemini-2.5-flash");
    expect(result.totalTokens).toBe(350);
  });

  it("enforces disabled systemEnabled & disabled individual agents", async () => {
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: false,
      activeAgents: ["manager"],
    });
    await expect(assertAgentEnabled("manager")).rejects.toThrow(
      AgentDisabledError
    );

    mockAgentLogCreate.mockResolvedValue({});
    const tasks = await decideNextActions();
    expect(tasks).toEqual([]);
  });

  it("social distributor reports not_configured and blocks SSRF webhooks", async () => {
    const unconfigured = await distributeToSocials({
      title: "Dune",
      content: "Body",
      url: "https://atozmovies.in/movies/dune",
    });
    expect(unconfigured.every((r) => r.status === "not_configured")).toBe(true);

    process.env.TWITTER_WEBHOOK_URL = "http://169.254.169.254/latest/meta-data/";
    const ssrf = await distributeToSocials({
      title: "Dune",
      content: "Body",
      url: "https://atozmovies.in/movies/dune",
    });
    expect(ssrf.find((r) => r.provider === "twitter")?.status).toBe("failed");
  });
});
