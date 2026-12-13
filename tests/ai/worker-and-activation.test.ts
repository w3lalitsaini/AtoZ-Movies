import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { UnrecoverableError } from "bullmq";

vi.mock("bullmq", async (importOriginal) => {
  const actual = await importOriginal<typeof import("bullmq")>();
  return {
    ...actual,
    Worker: class MockWorker {
      name: string;
      constructor(name: string) {
        this.name = name;
      }
      on() {
        return this;
      }
      async close() {
        return undefined;
      }
    },
  };
});

const mockGetServerSession = vi.fn();
const mockAgentConfigFindOne = vi.fn();
const mockAgentConfigCreate = vi.fn();
const mockAIJobFindOneAndUpdate = vi.fn();
const mockAIJobCreate = vi.fn();
const mockAgentLogCreate = vi.fn();
const mockAuditCreate = vi.fn();
const mockResearchMovie = vi.fn();
const mockGenerateContent = vi.fn();
const mockOptimizeForSEO = vi.fn();
const mockMonetizeContent = vi.fn();
const mockValidateContent = vi.fn();
const mockPublishContent = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

vi.mock("@/models/AgentConfig", () => ({
  default: {
    findOne: (...args: unknown[]) => mockAgentConfigFindOne(...args),
    create: (...args: unknown[]) => mockAgentConfigCreate(...args),
  },
}));
vi.mock("@/models/AIJob", () => ({
  default: {
    findOneAndUpdate: (...args: unknown[]) => mockAIJobFindOneAndUpdate(...args),
    create: (...args: unknown[]) => mockAIJobCreate(...args),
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

vi.mock("@/lib/ai/agents/researcher", () => ({
  researchMovie: (...args: unknown[]) => mockResearchMovie(...args),
}));
vi.mock("@/lib/ai/agents/writer", () => ({
  generateContent: (...args: unknown[]) => mockGenerateContent(...args),
}));
vi.mock("@/lib/ai/agents/optimizer", () => ({
  optimizeForSEO: (...args: unknown[]) => mockOptimizeForSEO(...args),
}));
vi.mock("@/lib/ai/agents/monetizer", () => ({
  monetizeContent: (...args: unknown[]) => mockMonetizeContent(...args),
}));
vi.mock("@/lib/ai/guardrails", () => ({
  validateContent: (...args: unknown[]) => mockValidateContent(...args),
}));
vi.mock("@/lib/ai/agents/publisher", () => ({
  publishContent: (...args: unknown[]) => mockPublishContent(...args),
}));

import { assertAgentEnabled, AgentDisabledError } from "@/lib/ai/activation";
import { decideNextActions } from "@/lib/ai/agents/manager";
import { distributeToSocials } from "@/lib/ai/agents/distributor";
import { buildDeterministicJobId } from "@/lib/ai/queue";
import {
  createAgentWorker,
  processAgentJob,
  shutdownAgentWorker,
} from "@/lib/ai/worker";
import { POST as postCreateManual } from "@/app/api/admin/agent/create-manual/route";

describe("AI Agent Queue, Worker, Activation & Distributor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.TWITTER_WEBHOOK_URL;
    delete process.env.YOUTUBE_WEBHOOK_URL;
    delete process.env.YOUTUBE_API_KEY;
    delete process.env.INSTAGRAM_WEBHOOK_URL;
    delete process.env.INSTAGRAM_ACCESS_TOKEN;
  });

  it("rejects disabled system or disabled individual agent in AgentConfig", async () => {
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: false,
      activeAgents: ["manager", "researcher", "writer"],
    });
    await expect(assertAgentEnabled("manager")).rejects.toThrow(
      AgentDisabledError
    );

    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: true,
      activeAgents: ["manager"],
    });
    await expect(assertAgentEnabled("writer")).rejects.toThrow(
      'Agent "writer" is currently disabled'
    );
  });

  it("manager decideNextActions respects AgentConfig.systemEnabled", async () => {
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: false,
      activeAgents: ["manager"],
      featureToggles: { autoGen: true },
    });
    mockAgentLogCreate.mockResolvedValue({});

    const tasks = await decideNextActions();
    expect(tasks).toEqual([]);
    expect(mockAgentLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "system_halt",
        status: "success",
      })
    );
  });

  it("processAgentJob executes full pipeline and updates AIJob & AgentLog", async () => {
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: true,
      activeAgents: ["manager", "researcher", "writer"],
    });
    mockAIJobFindOneAndUpdate.mockResolvedValue({});
    mockAgentLogCreate.mockResolvedValue({});
    mockResearchMovie.mockResolvedValue({
      title: "Inception",
      overview: "Mind-bending film",
      genres: ["Sci-Fi"],
    });
    mockGenerateContent.mockResolvedValue("Long form review...");
    mockOptimizeForSEO.mockResolvedValue({
      title: "Inception Review",
      metaDescription: "Review",
    });
    mockMonetizeContent.mockResolvedValue("Long form review...");
    mockValidateContent.mockResolvedValue({ valid: true });
    mockPublishContent.mockResolvedValue({
      _id: { toString: () => "movie-1" },
      slug: "inception",
    });

    const result = await processAgentJob({
      id: "bull-1",
      name: "create_movie_draft",
      data: { jobId: "job_123", title: "Inception", type: "movie" },
      attemptsMade: 0,
    });

    expect(result).toEqual({ movieId: "movie-1", slug: "inception" });
    expect(mockAIJobFindOneAndUpdate).toHaveBeenCalledWith(
      { jobId: "job_123" },
      { $set: { status: "running" } }
    );
    expect(mockAIJobFindOneAndUpdate).toHaveBeenCalledWith(
      { jobId: "job_123" },
      expect.objectContaining({
        $set: expect.objectContaining({
          status: "completed",
          approvalStatus: "pending",
        }),
      })
    );
  });

  it("processAgentJob throws UnrecoverableError when agent is disabled", async () => {
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: false,
      activeAgents: [],
    });
    mockAgentLogCreate.mockResolvedValue({});

    await expect(
      processAgentJob({
        id: "bull-2",
        name: "create_movie_draft",
        data: { jobId: "job_disabled", title: "Dune", type: "movie" },
        attemptsMade: 0,
      })
    ).rejects.toThrow(UnrecoverableError);
  });

  it("builds deterministic jobId to prevent duplicate active jobs", () => {
    const id1 = buildDeterministicJobId("create_movie_draft", {
      title: "Dune: Part Two",
    });
    const id2 = buildDeterministicJobId("create_movie_draft", {
      title: "dune: part two",
    });
    expect(id1).toBe(id2);
    expect(id1).toBe("create_movie_draft__dune-part-two");
  });

  it("creates and gracefully shuts down BullMQ Worker without throwing", async () => {
    const worker = createAgentWorker({ concurrency: 1, timeoutMs: 5000 });
    expect(worker.name).toBe("agent-tasks");
    // Close immediately without waiting on live Redis socket
    await expect(shutdownAgentWorker(worker)).resolves.toBeUndefined();
  });

  it("social distributor reports honest not_configured state when credentials are absent", async () => {
    const results = await distributeToSocials({
      title: "Inception",
      content: "Review body",
      url: "https://atozmovies.in/movies/inception",
    });

    expect(results).toHaveLength(3);
    for (const r of results) {
      expect(r.status).toBe("not_configured");
      expect(r.posted).toBe(false);
    }
  });

  it("POST /api/admin/agent/create-manual enforces admin RBAC and disabled-agent 409", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });
    const userRes = await postCreateManual(
      new NextRequest("http://localhost:3000/api/admin/agent/create-manual", {
        method: "POST",
        body: JSON.stringify({ title: "Dune" }),
      })
    );
    expect(userRes.status).toBe(403);

    mockGetServerSession.mockResolvedValue({
      user: { id: "a1", email: "admin@example.com", role: "admin" },
    });
    mockAgentConfigFindOne.mockResolvedValue({
      systemEnabled: false,
      activeAgents: [],
    });
    const disabledRes = await postCreateManual(
      new NextRequest("http://localhost:3000/api/admin/agent/create-manual", {
        method: "POST",
        body: JSON.stringify({ title: "Dune" }),
      })
    );
    expect(disabledRes.status).toBe(409);
  });

  it("blocks SSRF webhook URLs in social distributor", async () => {
    process.env.TWITTER_WEBHOOK_URL = "http://169.254.169.254/latest/meta-data/";
    const results = await distributeToSocials({
      title: "Inception",
      content: "Review body",
      url: "https://atozmovies.in/movies/inception",
    });
    const twitter = results.find((r) => r.provider === "twitter");
    expect(twitter?.status).toBe("failed");
    expect(twitter?.posted).toBe(false);
    expect(twitter?.reason).toContain("Unsafe");
  });
});
