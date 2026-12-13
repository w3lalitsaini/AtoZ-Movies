import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import { researchMovie } from "@/lib/ai/agents/researcher";
import { generateContent } from "@/lib/ai/agents/writer";
import { optimizeForSEO } from "@/lib/ai/agents/optimizer";
import { monetizeContent } from "@/lib/ai/agents/monetizer";
import { publishContent } from "@/lib/ai/agents/publisher";
import { logAgentActivity } from "@/lib/ai/logger";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/services/audit.service";

const createManualSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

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

    const { title } = parsed.data;
    await connectDB();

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
    const message = error instanceof Error ? error.message : "Unknown error";
    await logAgentActivity({
      agent: "manager",
      level: "error",
      action: "manual_creation_failed",
      details: `Failure in AI draft chain (${jobId}): ${message}`,
    });
    return NextResponse.json(
      { success: false, error: "AI draft generation failed" },
      { status: 500 }
    );
  }
}
