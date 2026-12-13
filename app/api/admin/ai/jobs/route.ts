import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import Movie from "@/models/Movie";
import Blog from "@/models/Blog";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { parsePaginationParams } from "@/schemas/common.schema";
import { recordAuditLog } from "@/services/audit.service";

const reviewJobSchema = z.object({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid job ID"),
  decision: z.enum(["approved", "rejected"]),
});

export async function GET(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePaginationParams(searchParams, 20, 50);
    const approvalStatus = searchParams.get("approvalStatus");

    const query: Record<string, unknown> = {};
    if (
      approvalStatus === "pending" ||
      approvalStatus === "approved" ||
      approvalStatus === "rejected"
    ) {
      query.approvalStatus = approvalStatus;
    }

    const [jobs, total] = await Promise.all([
      AIJob.find(query)
        .populate("initiatedBy", "name email")
        .populate("approvedBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      AIJob.countDocuments(query),
    ]);

    return NextResponse.json({
      success: true,
      jobs,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load AI jobs" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = reviewJobSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid approval request",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const job = await AIJob.findById(parsed.data.id);
    if (!job) {
      return NextResponse.json(
        { success: false, error: "AI job not found" },
        { status: 404 }
      );
    }

    job.approvalStatus = parsed.data.decision;
    job.approvedBy = new mongoose.Types.ObjectId(auth.session.user.id);
    job.approvedAt = new Date();
    await job.save();

    if (job.targetId && mongoose.isValidObjectId(job.targetId)) {
      if (job.targetType === "Movie") {
        await Movie.findByIdAndUpdate(job.targetId, {
          $set: {
            humanApproved: parsed.data.decision === "approved",
            status: parsed.data.decision === "approved" ? "active" : "inactive",
          },
        });
      } else if (job.targetType === "Blog") {
        await Blog.findByIdAndUpdate(job.targetId, {
          $set: {
            humanApproved: parsed.data.decision === "approved",
            status: parsed.data.decision === "approved" ? "published" : "draft",
          },
        });
      }
    }

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: `ai_job.${parsed.data.decision}`,
      targetType: "AIJob",
      targetId: job._id.toString(),
      metadata: { jobId: job.jobId, targetType: job.targetType, targetId: job.targetId },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, job });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update AI job" },
      { status: 500 }
    );
  }
}
