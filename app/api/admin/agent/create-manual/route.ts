import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import { AgentDisabledError, assertAgentEnabled } from "@/lib/ai/activation";
import { inngest } from "@/lib/inngest/client";
import { AI_AGENT_REQUESTED_EVENT } from "@/lib/inngest/events";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai/gemini";
import { researchMovie } from "@/lib/ai/agents/researcher";
import { generateContentWithMeta } from "@/lib/ai/agents/writer";
import { optimizeForSEO } from "@/lib/ai/agents/optimizer";
import { monetizeContent } from "@/lib/ai/agents/monetizer";
import { publishContent } from "@/lib/ai/agents/publisher";
import { validateContent } from "@/lib/ai/guardrails";
import { logAgentActivity } from "@/lib/ai/logger";
import { requireRole } from "@/lib/security/rbac";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/services/audit.service";

const createManualSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  mode: z.enum(["async", "sync"]).optional().default("async"),
});

function buildIdempotencyKey(title: string): string {
  const normalized = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return `movie_draft:${normalized}`;
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  const rateLimit = await checkRateLimit(auth.session.user.id, {
    keyPrefix: "ai-create-manual",
    limit: 10,
    windowSeconds: 300,
  });
  if (!rateLimit.allowed) {
    return rateLimitExceededResponse(rateLimit.retryAfterSeconds);
  }

  const jobId = `job_${crypto.randomUUID()}`;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = createManualSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Title is required",
        },
        { status: 400 }
      );
    }

    const { title, mode } = parsed.data;
    await connectDB();

    await assertAgentEnabled("manager");
    await assertAgentEnabled("researcher");
    await assertAgentEnabled("writer");

    const idempotencyKey = buildIdempotencyKey(title);
    const existingActive = await AIJob.findOne({
      idempotencyKey,
      status: { $in: ["queued", "running", "enqueue_failed"] },
    }).lean();

    if (existingActive) {
      return NextResponse.json(
        {
          success: true,
          deduplicated: true,
          job: existingActive,
          requiresApproval: true,
        },
        { status: 200 }
      );
    }

    if (mode === "async") {
      // Persist AIJob BEFORE publishing event to avoid losing jobs
      const job = await AIJob.create({
        jobId,
        idempotencyKey,
        initiatedBy: auth.session.user.id,
        agentName: "writer",
        jobType: "movie_draft",
        targetType: "Movie",
        input: { title },
        provider: isGeminiConfigured() ? "gemini" : "groq",
        modelName: isGeminiConfigured()
          ? getConfiguredGeminiModel()
          : "llama-3.3-70b-versatile",
        status: "queued",
        attempts: 0,
        approvalStatus: "pending",
      });

      try {
        await inngest.send({
          name: AI_AGENT_REQUESTED_EVENT,
          data: { jobId },
        });
      } catch {
        await AIJob.findByIdAndUpdate(job._id, {
          $set: {
            status: "enqueue_failed",
            errorDetails:
              "Failed to dispatch event to Inngest. Use Retry in Admin AI Jobs.",
          },
        });
        return NextResponse.json(
          {
            success: false,
            jobId,
            recoverable: true,
            error: "Event dispatch failed; job saved as enqueue_failed for retry.",
          },
          { status: 503 }
        );
      }

      await recordAuditLog({
        actorId: auth.session.user.id,
        actorEmail: auth.session.user.email,
        actorRole: auth.session.user.role,
        action: "ai_job.enqueue_inngest",
        targetType: "AIJob",
        targetId: job._id.toString(),
        metadata: { jobId, title, mode: "async" },
        ip: getClientIp(req),
      });

      return NextResponse.json(
        {
          success: true,
          queued: true,
          job,
          requiresApproval: true,
        },
        { status: 202 }
      );
    }

    // Synchronous execution fallback
    const startedAt = Date.now();
    await logAgentActivity({
      agent: "manager",
      level: "info",
      action: "start_manual_creation",
      details: `Initiating synchronous AI draft chain (${jobId}) for: ${title}`,
    });

    const metadata = await researchMovie(title);
    if (!metadata) throw new Error("Researcher failed to find movie metadata.");

    const writing = await generateContentWithMeta({
      topic: title,
      type: "review",
      context: metadata,
    });

    const seoData = await optimizeForSEO({
      title,
      content: writing.content,
      description: metadata.overview || "",
      keywords: metadata.genres || [],
    });

    const finalContent = await monetizeContent({
      content: writing.content,
      type: "movie",
    });

    const guardrail = await validateContent("movie", {
      title,
      content: finalContent,
      action: "create",
    });
    if (!guardrail.valid) {
      return NextResponse.json(
        {
          success: false,
          error: guardrail.reason || "Content failed guardrail validation",
        },
        { status: 400 }
      );
    }

    const movie = await publishContent({
      title,
      content: finalContent,
      metadata,
      seo: seoData,
      type: "movie",
    });

    const durationMs = Date.now() - startedAt;
    const job = await AIJob.create({
      jobId,
      idempotencyKey,
      initiatedBy: auth.session.user.id,
      agentName: "writer",
      jobType: "movie_draft",
      targetType: "Movie",
      targetId: movie._id.toString(),
      input: { title },
      output: { movieId: movie._id.toString(), slug: movie.slug },
      provider: writing.provider,
      modelName: writing.model,
      status: "completed",
      attempts: 1,
      durationMs,
      usage: {
        promptTokens: writing.promptTokens,
        completionTokens: writing.completionTokens,
        totalTokens: writing.totalTokens,
        estimatedCost: 0,
      },
      approvalStatus: "pending",
    });

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "ai_job.create_draft",
      targetType: "AIJob",
      targetId: job._id.toString(),
      metadata: { jobId, title, movieSlug: movie.slug, model: writing.model },
      ip: getClientIp(req),
    });

    return NextResponse.json({
      success: true,
      job,
      movie,
      requiresApproval: true,
    });
  } catch (error) {
    if (error instanceof AgentDisabledError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 409 }
      );
    }
    const message = error instanceof Error ? error.message : "Unknown error";
    await logAgentActivity({
      agent: "manager",
      level: "error",
      action: "manual_creation_failed",
      details: `Failure in AI draft chain (${jobId}): ${message}`,
    }).catch(() => {});
    return NextResponse.json(
      { success: false, error: "AI draft generation failed" },
      { status: 500 }
    );
  }
}
