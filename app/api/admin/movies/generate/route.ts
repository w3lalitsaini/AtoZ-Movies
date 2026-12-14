import { NextRequest, NextResponse } from "next/server";
import { requireRole } from "@/lib/security/rbac";
import {
  GeminiNotConfiguredError,
  GeminiQuotaError,
  generateWithGemini,
} from "@/lib/ai/gemini";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireRole(["admin", "owner"]);
    if (auth.error) return auth.error;

    const body = await req.json().catch(() => null);
    const title = typeof body?.title === "string" ? body.title.trim() : "";
    if (!title) {
      return NextResponse.json(
        { success: false, error: "Title is required" },
        { status: 400 }
      );
    }

    const prompt = `Generate detailed movie metadata for the movie: "${title}".
Return ONLY a valid JSON object with the following fields:
- description (synopsis, 3-4 paragraphs)
- releaseYear (number)
- duration (number in minutes)
- imdbRating (number 0-10)
- director (string)
- cast (array of objects with name, character)
- genres (array of strings)
- metaTitle (SEO title)
- metaDescription (SEO description, max 160 chars)
- category (one of: bollywood, hollywood, south-hindi, dual-audio, web-series)
- language (primary language)`;

    const result = await generateWithGemini(prompt, {
      systemInstruction:
        "You are a professional movie database assistant. Return only valid JSON without markdown code fences.",
    });

    let metadata: Record<string, unknown>;
    try {
      const jsonStr = result.text.replace(/```json|```/gi, "").trim();
      metadata = JSON.parse(jsonStr);
    } catch {
      throw new Error("Gemini returned invalid JSON format. Please try again.");
    }

    const poster =
      typeof metadata.poster === "string" && metadata.poster
        ? metadata.poster
        : `https://placehold.co/600x900/1a1a1a/ffffff?text=${encodeURIComponent(title)}+Poster`;
    const backdrop =
      typeof metadata.backdrop === "string" && metadata.backdrop
        ? metadata.backdrop
        : `https://placehold.co/1280x720/1a1a1a/ffffff?text=${encodeURIComponent(title)}+Backdrop`;

    return NextResponse.json({
      success: true,
      data: {
        ...metadata,
        poster,
        backdrop,
      },
      meta: {
        provider: "gemini",
        model: result.model,
        usage: {
          promptTokens: result.promptTokens,
          completionTokens: result.completionTokens,
          totalTokens: result.totalTokens,
        },
      },
    });
  } catch (error: unknown) {
    if (error instanceof GeminiNotConfiguredError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 503 }
      );
    }
    if (error instanceof GeminiQuotaError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 429 }
      );
    }
    const message =
      error instanceof Error ? error.message : "Gemini generation failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
