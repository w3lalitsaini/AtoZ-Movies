import { logAgentActivity } from "../logger";
import { generateAIText } from "../provider";
import { isGeminiConfigured } from "../gemini";

export interface SEOParams {
  title: string;
  description: string;
  content: string;
  keywords: string[];
}

export async function optimizeForSEO(params: SEOParams) {
  await logAgentActivity({
    agent: "optimizer",
    level: "thinking",
    action: "seo_optimization",
    details: `Optimizing content for "${params.title}" to maximize search visibility.`,
    reasoning: {
      thought: `Analyzing keyword density and meta-description appeal for "${params.title}".`,
      alternatives: ["Basic keywords", "Deep LSI optimization", "CTR-focused titles"],
      decision: "Deep LSI optimization",
      confidence: 0.89,
    },
  });

  if (!isGeminiConfigured() && !process.env.GROQ_API_KEY?.trim()) {
    return {
      title: `${params.title} — Reviews, Cast & Streaming Guide`,
      metaDescription: params.description.slice(0, 160),
      seoScore: 70,
    };
  }

  try {
    const prompt = `You are a world-class SEO strategist.
Optimize the following for search engines:
Title: ${params.title}
Description: ${params.description}
Keywords: ${params.keywords.join(", ")}

Return ONLY a JSON object:
{
  "title": "Optimized SEO Title",
  "metaDescription": "Optimized Meta Description (max 160 chars)",
  "slug": "optimized-slug",
  "seoScore": 95
}`;

    const systemPrompt =
      "You are a world-class SEO strategist. Return only valid JSON.";
    const aiRes = await generateAIText(prompt, systemPrompt);
    const cleanJson = aiRes.text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleanJson);
  } catch {
    return {
      title: params.title,
      metaDescription: params.description.slice(0, 160),
      seoScore: 70,
    };
  }
}
