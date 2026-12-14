import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGenerateContent = vi.fn();
const mockGetServerSession = vi.fn();

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = {
      generateContent: (...args: unknown[]) => mockGenerateContent(...args),
    };
  },
}));

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));

import {
  generateWithGemini,
  GeminiNotConfiguredError,
  GeminiQuotaError,
  isGeminiConfigured,
} from "@/lib/ai/gemini";
import { POST as postGenerateMovie } from "@/app/api/admin/movies/generate/route";

describe("Gemini manual movie content generation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_MODEL;
  });

  it("throws GeminiNotConfiguredError when GEMINI_API_KEY is missing", async () => {
    expect(isGeminiConfigured()).toBe(false);
    await expect(generateWithGemini("hello")).rejects.toThrow(
      GeminiNotConfiguredError
    );
  });

  it("maps 429 quota exhaustion to GeminiQuotaError", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    mockGenerateContent.mockRejectedValue({
      status: 429,
      message: "RESOURCE_EXHAUSTED: quota exceeded",
    });

    await expect(generateWithGemini("hello")).rejects.toThrow(
      GeminiQuotaError
    );
  });

  it("generates structured movie metadata via Gemini for admin users", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key";
    mockGetServerSession.mockResolvedValue({
      user: { id: "a1", email: "admin@example.com", role: "admin" },
    });
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        description: "A thief steals corporate secrets through dream-sharing.",
        releaseYear: 2010,
        duration: 148,
        imdbRating: 8.8,
        director: "Christopher Nolan",
        cast: [{ name: "Leonardo DiCaprio", character: "Cobb" }],
        genres: ["Sci-Fi", "Thriller"],
        metaTitle: "Inception (2010) Movie",
        metaDescription: "Watch Inception details and cast.",
        category: "hollywood",
        language: "English",
      }),
      usageMetadata: {
        promptTokenCount: 25,
        candidatesTokenCount: 80,
        totalTokenCount: 105,
      },
    });

    const req = new NextRequest("http://localhost:3000/api/admin/movies/generate", {
      method: "POST",
      body: JSON.stringify({ title: "Inception" }),
    });
    const res = await postGenerateMovie(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.director).toBe("Christopher Nolan");
    expect(json.meta.provider).toBe("gemini");
    expect(json.meta.usage.totalTokens).toBe(105);
  });
});
