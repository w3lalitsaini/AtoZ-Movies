import { NonRetriableError } from "inngest";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import { inngest } from "@/lib/inngest/client";
import {
  AI_AGENT_REQUESTED_EVENT,
  aiAgentRequestedSchema,
} from "@/lib/inngest/events";
import { AgentDisabledError, assertAgentEnabled } from "@/lib/ai/activation";
import { GeminiNotConfiguredError } from "@/lib/ai/gemini";
import { researchMovie } from "@/lib/ai/agents/researcher";
import { generateContentWithMeta } from "@/lib/ai/agents/writer";
import { optimizeForSEO } from "@/lib/ai/agents/optimizer";
import { monetizeContent } from "@/lib/ai/agents/monetizer";
import { publishContent } from "@/lib/ai/agents/publisher";
import { validateContent } from "@/lib/ai/guardrails";
import { logAgentActivity } from "@/lib/ai/logger";

export const aiAgentFunction = inngest.createFunction(
  {
    id: "ai-agent-draft-pipeline",
    triggers: { event: AI_AGENT_REQUESTED_EVENT },
    retries: 3,
    concurrency: { limit: 1 }, // Safe for Gemini free-tier quota
    idempotency: "event.data.jobId",
    onFailure: async ({ event, error }) => {
      const jobId = (event.data as { event?: { data?: { jobId?: string } } })
        ?.event?.data?.jobId;
      if (!jobId) return;

      const safeMessage =
        error?.message?.slice(0, 300) || "AI job execution failed";
      try {
        await connectDB();
        await AIJob.findOneAndUpdate(
          { jobId },
          {
            $set: {
              status: "failed",
              errorDetails: safeMessage,
            },
          }
        );
        await logAgentActivity({
          agent: "inngest",
          level: "error",
          action: "job_failed",
          details: `Job ${jobId} failed: ${safeMessage}`,
          metadata: { jobId },
        });
      } catch {
        // Never throw inside onFailure
      }
    },
  },
  async ({ event, step }) => {
    const startedAt = Date.now();

    const parsed = aiAgentRequestedSchema.safeParse(event.data);
    if (!parsed.success) {
      throw new NonRetriableError("Invalid ai/agent.requested event payload");
    }

    const { jobId } = parsed.data;

    // Step 1: Load & atomically claim AIJob (idempotent)
    const job = await step.run("load-and-claim-job", async () => {
      await connectDB();
      const existing = await AIJob.findOne({ jobId }).lean();
      if (!existing) {
        throw new NonRetriableError(`AIJob ${jobId} not found`);
      }

      if (existing.status === "completed") {
        return { alreadyCompleted: true as const, title: String(existing.input?.title || "") };
      }

      const claimed = await AIJob.findOneAndUpdate(
        {
          jobId,
          status: { $in: ["queued", "enqueue_failed", "running", "failed"] },
        },
        {
          $set: { status: "running", errorDetails: "" },
          $inc: { attempts: 1 },
        },
        { new: true }
      ).lean();

      if (!claimed) {
        return { alreadyCompleted: true as const, title: String(existing.input?.title || "") };
      }

      const title = String(claimed.input?.title || "").trim();
      if (!title) {
        throw new NonRetriableError("AIJob input.title is missing");
      }

      return { alreadyCompleted: false as const, title };
    });

    if (job.alreadyCompleted) {
      return { jobId, skipped: true, reason: "Already completed" };
    }

    // Step 2: Check global kill-switch and individual agent activation
    await step.run("check-activation", async () => {
      try {
        await assertAgentEnabled("manager");
        await assertAgentEnabled("researcher");
        await assertAgentEnabled("writer");
      } catch (err) {
        if (err instanceof AgentDisabledError) {
          await AIJob.findOneAndUpdate(
            { jobId },
            { $set: { status: "failed", errorDetails: err.message } }
          );
          await logAgentActivity({
            agent: "inngest",
            level: "warning",
            action: "job_rejected_disabled",
            details: err.message,
            metadata: { jobId },
          });
          throw new NonRetriableError(err.message);
        }
        throw err;
      }
    });

    // Step 3: Research metadata
    const metadata = await step.run("research-metadata", async () => {
      const res = await researchMovie(job.title);
      if (!res) {
        throw new Error(`Researcher found no metadata for "${job.title}"`);
      }
      return res;
    });

    // Step 4: Generate & optimize AI content (Gemini SDK)
    const generated = await step.run("generate-and-optimize", async () => {
      try {
        const writing = await generateContentWithMeta({
          topic: job.title,
          type: "review",
          context: metadata,
        });

        const seoData = await optimizeForSEO({
          title: job.title,
          content: writing.content,
          description: metadata.overview || "",
          keywords: metadata.genres || [],
        });

        const finalContent = await monetizeContent({
          content: writing.content,
          type: "movie",
        });

        const guardrail = await validateContent("movie", {
          title: job.title,
          content: finalContent,
          action: "create",
        });
        if (!guardrail.valid) {
          throw new NonRetriableError(
            guardrail.reason || "Content failed guardrail validation"
          );
        }

        return {
          finalContent,
          seoData,
          provider: writing.provider,
          model: writing.model,
          promptTokens: writing.promptTokens,
          completionTokens: writing.completionTokens,
          totalTokens: writing.totalTokens,
        };
      } catch (err) {
        if (err instanceof GeminiNotConfiguredError) {
          throw new NonRetriableError(err.message);
        }
        throw err;
      }
    });

    // Step 5: Persist draft & finalize AIJob + AgentLog (idempotent upsert)
    const persisted = await step.run("persist-draft", async () => {
      await connectDB();
      const movie = await publishContent({
        title: job.title,
        content: generated.finalContent,
        metadata,
        seo: generated.seoData,
        type: "movie",
      });

      const durationMs = Date.now() - startedAt;

      await AIJob.findOneAndUpdate(
        { jobId },
        {
          $set: {
            status: "completed",
            approvalStatus: "pending",
            targetId: movie._id.toString(),
            provider: generated.provider,
            modelName: generated.model,
            durationMs,
            output: {
              movieId: movie._id.toString(),
              slug: movie.slug,
            },
            usage: {
              promptTokens: generated.promptTokens,
              completionTokens: generated.completionTokens,
              totalTokens: generated.totalTokens,
              estimatedCost: 0,
            },
          },
        }
      );

      await logAgentActivity({
        agent: "inngest",
        level: "success",
        action: "job_completed",
        details: `Draft saved for "${job.title}" using ${generated.model} (awaiting human approval).`,
        metadata: {
          jobId,
          movieId: movie._id.toString(),
          slug: movie.slug,
          model: generated.model,
          durationMs,
        },
      });

      return {
        jobId,
        movieId: movie._id.toString(),
        slug: movie.slug,
        model: generated.model,
      };
    });

    return persisted;
  }
);
