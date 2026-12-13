import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import { AgentDisabledError, assertAgentEnabled } from "@/lib/ai/activation";
import { addTask } from "@/lib/ai/queue";
import { researchMovie } from "@/lib/ai/agents/researcher";
import { generateContent } from "@/lib/ai/agents/writer";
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
  mode: z.enum(["sync", "async"]).optional().default("sync"),
});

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

    if (mode === "async") {
      const job = await AIJob.create({
        jobId,
        initiatedBy: auth.session.user.id,
        jobType: "movie_draft",
        targetType: "Movie",
        input: { title },
        status: "queued",
        approvalStatus: "pending",
      });

      try {
        await addTask("create_movie_draft", { jobId, title, type: "movie" }, 2);
      } catch {
        await AIJob.findByIdAndUpdate(job._id, {
          $set: {
            status: "failed",
            errorDetails: "Redis queue unavailable",
          },
        });
        return NextResponse.json(
          {
            success: false,
            error: "Background queue (Redis) is unavailable",
          },
          { status: 503 }
        );
      }

      await recordAuditLog({
        actorId: auth.session.user.id,
        actorEmail: auth.session.user.email,
        actorRole: auth.session.user.role,
        action: "ai_job.enqueue_draft",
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

    await logAgentActivity({
      agent: "manager",
      level: "info",
      action: "start_manual_creation",
      details: `Initiating AI draft chain (${jobId}) for: ${title}`,
    });

    const metadata = await researchMovie(title);
    if (!metadata) throw new Error("Researcher failed to find movie metadata.");

    const rawContent = await generateContent({
      topic: title,
      type: "review",
      context: JSON.stringify(metadata),
    });

    const seoData = await optimizeForSEO({
      title,
      content: rawContent,
      description: metadata.overview || "",
      keywords: metadata.genres || [],
    });

    const finalContent = await monetizeContent({
      content: rawContent,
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

    const job = await AIJob.create({
      jobId,
      initiatedBy: auth.session.user.id,
      jobType: "movie_draft",
      targetType: "Movie",
      targetId: movie._id.toString(),
      input: { title },
      output: { movieId: movie._id.toString(), slug: movie.slug },
      status: "completed",
      approvalStatus: "pending",
    });

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "ai_job.create_draft",
      targetType: "AIJob",
      targetId: job._id.toString(),
      metadata: { jobId, title, movieSlug: movie.slug },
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
