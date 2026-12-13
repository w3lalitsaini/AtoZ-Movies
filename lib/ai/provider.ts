import {
  GeminiNotConfiguredError,
  generateWithGemini,
  getConfiguredGeminiModel,
  isGeminiConfigured,
} from "./gemini";
import { getGroqCompletion } from "./groq";

export interface AIProviderResult {
  text: string;
  provider: "gemini" | "groq";
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export class AIProviderNotConfiguredError extends Error {
  constructor() {
    super(
      "No AI provider is configured. Set GEMINI_API_KEY (or GROQ_API_KEY) in environment variables."
    );
    this.name = "AIProviderNotConfiguredError";
  }
}

export async function generateAIText(
  prompt: string,
  systemInstruction?: string
): Promise<AIProviderResult> {
  if (isGeminiConfigured()) {
    const res = await generateWithGemini(prompt, {
      systemInstruction,
      model: getConfiguredGeminiModel(),
    });
    return {
      ...res,
      provider: "gemini",
    };
  }

  if (process.env.GROQ_API_KEY?.trim()) {
    const text = await getGroqCompletion(prompt, systemInstruction);
    if (!text.trim()) {
      throw new Error("Groq returned an empty response");
    }
    return {
      text: text.trim(),
      provider: "groq",
      model: "llama-3.3-70b-versatile",
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
    };
  }

  if (!isGeminiConfigured()) {
    throw new GeminiNotConfiguredError();
  }
  throw new AIProviderNotConfiguredError();
}
