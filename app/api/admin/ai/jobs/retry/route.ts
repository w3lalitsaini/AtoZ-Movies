import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import { assertAgentEnabled, AgentDisabledError } from "@/lib/ai/activation";
import { inngest } from "@/lib/inngest/client";
import { AI_AGENT_REQUESTED_EVENT } from "@/lib/inngest/events";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/services/audit.service";

const retrySchema = z.object({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid AIJob ID"),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = retrySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid retry payload",
        },
        { status: 400 }
      );
    }

    await connectDB();
    await assertAgentEnabled("manager");
    await assertAgentEnabled("writer");

    const job = await AIJob.findById(parsed.data.id);
    if (!job) {
      return NextResponse.json(
        { success: false, error: "AIJob not found" },
        { status: 404 }
      );
    }

    if (job.status !== "failed" && job.status !== "enqueue_failed") {
      return NextResponse.json(
        {
          success: false,
          error: `Only failed or enqueue_failed jobs can be retried (current: ${job.status})`,
        },
        { status: 400 }
      );
    }

    job.status = "queued";
    job.errorDetails = "";
    await job.save();

    try {
      await inngest.send({
        name: AI_AGENT_REQUESTED_EVENT,
        data: { jobId: job.jobId },
      });
    } catch {
      job.status = "enqueue_failed";
      job.errorDetails = "Retry event dispatch to Inngest failed";
      await job.save();
      return NextResponse.json(
        { success: false, error: "Failed to dispatch retry event to Inngest" },
        { status: 503 }
      );
    }

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "ai_job.retry",
      targetType: "AIJob",
      targetId: job._id.toString(),
      metadata: { jobId: job.jobId },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, job });
  } catch (error) {
    if (error instanceof AgentDisabledError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { success: false, error: "Failed to retry AI job" },
      { status: 500 }
    );
  }
}
