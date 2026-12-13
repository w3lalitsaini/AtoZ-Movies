import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { decideNextActions } from "@/lib/ai/agents/manager";
import { inngest } from "@/lib/inngest/client";
import { AI_AGENT_REQUESTED_EVENT } from "@/lib/inngest/events";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai/gemini";
import AIJob from "@/models/AIJob";
import AgentLog from "@/models/AgentLog";
import User from "@/models/User";

/**
 * Cron Endpoint: Triggered periodically (e.g. Vercel Cron).
 * Fail-closed: requires AGENT_SECRET to be configured and matched.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.AGENT_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    await connectDB();

    const tasks = await decideNextActions();
    if (tasks.length === 0) {
      await AgentLog.create({
        action: "cron_trigger",
        status: "pending",
        details: "Cron triggered. 0 tasks identified by Manager Agent.",
      });
      return NextResponse.json({ success: true, tasksFound: 0, queued: 0 });
    }

    const systemActor = await User.findOne({ role: { $in: ["owner", "admin"] } })
      .select("_id")
      .lean();
    if (!systemActor) {
      return NextResponse.json(
        { success: false, error: "No admin/owner account found to own AIJob" },
        { status: 500 }
      );
    }

    let queued = 0;
    for (const task of tasks) {
      const title =
        typeof task.payload?.title === "string" ? task.payload.title.trim() : "";
      if (!title) continue;

      const jobId = `job_${crypto.randomUUID()}`;
      const job = await AIJob.create({
        jobId,
        initiatedBy: systemActor._id,
        agentName: "manager",
        jobType: "movie_draft",
        targetType: "Movie",
        input: { title, reason: task.reason },
        provider: isGeminiConfigured() ? "gemini" : "groq",
        modelName: isGeminiConfigured()
          ? getConfiguredGeminiModel()
          : "llama-3.3-70b-versatile",
        status: "queued",
        approvalStatus: "pending",
      });

      try {
        await inngest.send({
          name: AI_AGENT_REQUESTED_EVENT,
          data: { jobId },
        });
        queued += 1;
      } catch {
        await AIJob.findByIdAndUpdate(job._id, {
          $set: {
            status: "enqueue_failed",
            errorDetails: "Cron event dispatch to Inngest failed",
          },
        });
      }
    }

    await AgentLog.create({
      action: "cron_trigger",
      status: queued > 0 ? "success" : "fail",
      details: `Cron triggered. ${tasks.length} tasks identified, ${queued} dispatched to Inngest.`,
    });

    return NextResponse.json({
      success: true,
      tasksFound: tasks.length,
      queued,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    try {
      await connectDB();
      await AgentLog.create({
        action: "cron_trigger",
        status: "fail",
        details: `Cron execution failed: ${message}`,
      });
    } catch {
      // Avoid masking original failure
    }
    return NextResponse.json(
      { success: false, error: "Cron execution failed" },
      { status: 500 }
    );
  }
}
