/**
 * Writer Agent
 * Generates reviews and blog articles via the configured AI provider (Gemini Developer API primary).
 */

import { logAgentActivity } from "../logger";
import { generateAIText, type AIProviderResult } from "../provider";

export interface WritingParams {
  type: "review" | "blog";
  topic: string;
  context: unknown;
}

export interface WritingOutput {
  content: string;
  provider: "gemini" | "groq";
  model: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}

export async function generateContentWithMeta(
  params: WritingParams
): Promise<WritingOutput> {
  await logAgentActivity({
    agent: "writer",
    level: "thinking",
    action: "generate_text",
    details: `Crafting high-engagement SEO ${params.type} for ${params.topic}.`,
    reasoning: {
      thought: `Parsing context for ${params.topic} to generate a structured narrative.`,
      alternatives: ["Standard summary", "Opinionated review", "Fact-based blog"],
      decision: params.type === "review" ? "Opinionated review" : "Fact-based blog",
      confidence: 0.91,
    },
  });

  const prompt = `You are a senior professional movie critic and blogger.
Write a ${params.type} for the movie: ${params.topic}.
Context: ${JSON.stringify(params.context)}

Guidelines:
- Use HTML tags for structure (h2, p, strong).
- Be engaging, opinionated, and insightful.
- Optimize for reader retention.
- Length: 500-800 words.`;

  const systemPrompt =
    "You are a senior professional movie critic and blogger. Return content with clean HTML tags.";
  const aiRes: AIProviderResult = await generateAIText(prompt, systemPrompt);

  return {
    content: aiRes.text,
    provider: aiRes.provider,
    model: aiRes.model,
    promptTokens: aiRes.promptTokens,
    completionTokens: aiRes.completionTokens,
    totalTokens: aiRes.totalTokens,
  };
}

export async function generateContent(params: WritingParams): Promise<string> {
  const result = await generateContentWithMeta(params);
  return result.content;
}
