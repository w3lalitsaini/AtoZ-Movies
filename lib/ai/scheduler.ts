/**
 * Parallel Agent Scheduler
 * Role: Orchestrates concurrent execution of specialized agents.
 */

import { researchMovie } from "./agents/researcher";
import { generateContent } from "./agents/writer";
import { optimizeForSEO } from "./agents/optimizer";
import { monetizeContent } from "./agents/monetizer";
import { publishContent } from "./agents/publisher";

export async function executeAgentTask(
  title: string,
  options: Record<string, unknown> = {}
) {
  void options;
  try {
    // 1. Research phase
    const metadata = await researchMovie(title);
    if (!metadata) throw new Error(`Research failed for: ${title}`);

    // 2. Parallel Generation & Optimization Phase
    const [review, blog] = await Promise.all([
      generateContent({ type: "review", topic: title, context: metadata }),
      generateContent({ type: "blog", topic: title, context: metadata })
    ]);

    // 3. SEO & Monetization Phase (Can also be parallel)
    const [seoReview, seoBlog] = await Promise.all([
      optimizeForSEO({ title, description: metadata.overview, content: review, keywords: metadata.genres }),
      optimizeForSEO({ title: `Why ${title} is trending`, description: metadata.overview, content: blog, keywords: metadata.genres })
    ]);

    const monetizedBlog = await monetizeContent({ 
      content: seoBlog.content || blog, 
      category: "movies", 
      type: "blog" 
    });

    // 4. Publishing Gate
    const result = await publishContent({
      title: seoBlog.title || title,
      content: monetizedBlog,
      metadata: {
        ...metadata,
        trendScore: typeof options.trendScore === "number" ? options.trendScore : 0,
        lastAgentAction: "create"
      },
      seo: seoBlog,
      type: "blog"
    });

    return result;
  } catch (error) {
    console.error(`Task Execution Error [${title}]:`, error);
    throw error;
  }
}
