import { GoogleGenAI } from "@google/genai";

export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const DEFAULT_GEMINI_TIMEOUT_MS = 45_000;

export class GeminiNotConfiguredError extends Error {
  constructor(message = "GEMINI_API_KEY is not configured") {
    super(message);
    this.name = "GeminiNotConfiguredError";
  }
}

export class GeminiQuotaError extends Error {
  status = 429;
  retryable = true;
  constructor(message = "Gemini API rate limit or quota exceeded") {
    super(message);
    this.name = "GeminiQuotaError";
  }
}

export class GeminiTransientError extends Error {
  retryable = true;
  constructor(message: string) {
    super(message);
    this.name = "GeminiTransientError";
  }
}

export interface GeminiResult {
  text: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getConfiguredGeminiModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}

export async function generateWithGemini(
  prompt: string,
  options?: {
    systemInstruction?: string;
    model?: string;
    timeoutMs?: number;
  }
): Promise<GeminiResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiNotConfiguredError();
  }

  const model = options?.model || getConfiguredGeminiModel();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_GEMINI_TIMEOUT_MS;
  const ai = new GoogleGenAI({ apiKey });

  let timer: NodeJS.Timeout | undefined;
  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config: options?.systemInstruction
          ? { systemInstruction: options.systemInstruction }
          : undefined,
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new GeminiTransientError(`Gemini request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
      }),
    ]);

    const text = (response.text || "").trim();
    if (!text) {
      throw new Error("Gemini returned an empty response");
    }

    const usage = response.usageMetadata;
    return {
      text,
      model,
      promptTokens: usage?.promptTokenCount ?? 0,
      completionTokens: usage?.candidatesTokenCount ?? 0,
      totalTokens: usage?.totalTokenCount ?? 0,
    };
  } catch (err) {
    if (
      err instanceof GeminiNotConfiguredError ||
      err instanceof GeminiQuotaError ||
      err instanceof GeminiTransientError
    ) {
      throw err;
    }

    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();

    if (
      lower.includes("429") ||
      lower.includes("quota") ||
      lower.includes("rate limit") ||
      lower.includes("resource_exhausted")
    ) {
      throw new GeminiQuotaError("Gemini free-tier quota or rate limit exceeded");
    }

    if (
      lower.includes("503") ||
      lower.includes("502") ||
      lower.includes("500") ||
      lower.includes("unavailable") ||
      lower.includes("timeout") ||
      lower.includes("network")
    ) {
      throw new GeminiTransientError(`Transient Gemini error: ${msg}`);
    }

    throw new Error(`Gemini generation failed: ${msg}`);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
