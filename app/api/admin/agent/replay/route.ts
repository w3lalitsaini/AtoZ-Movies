import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import { logAgentActivity } from "@/lib/ai/logger";
import AgentLog from "@/models/AgentLog";
import { requireRole } from "@/lib/security/rbac";

const replaySchema = z.object({
  logId: z.string().refine((val) => mongoose.isValidObjectId(val), {
    message: "Invalid log ID",
  }),
  action: z.literal("replay"),
});

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = replaySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid replay request",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const originalLog = await AgentLog.findById(parsed.data.logId);
    if (!originalLog) {
      return NextResponse.json(
        { success: false, error: "Log not found" },
        { status: 404 }
      );
    }

    await logAgentActivity({
      agent: "manager",
      level: "info",
      action: "replay_execution",
      details: `Replaying execution for task: ${originalLog.action} (requested by ${auth.session.user.email})`,
      reasoning: {
        thought: "Manual replay requested by Administrator for audit.",
        alternatives: ["Standard run", "Debug run", "Replay run"],
        decision: "Replay run",
        confidence: 1.0,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Replay sequence initiated.",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Replay failed" },
      { status: 500 }
    );
  }
}
