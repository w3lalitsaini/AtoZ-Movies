import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { decideNextActions } from "@/lib/ai/agents/manager";
import { addTask } from "@/lib/ai/queue";
import AgentLog from "@/models/AgentLog";

/**
 * Cron Endpoint: Triggered periodically (e.g. every 6 hours)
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
    for (const task of tasks) {
      await addTask(task.action, task, task.priority);
    }

    await AgentLog.create({
      action: "cron_trigger",
      status: tasks.length > 0 ? "success" : "pending",
      details: `Cron triggered. ${tasks.length} tasks identified by Manager Agent.`,
    });

    return NextResponse.json({ success: true, tasksFound: tasks.length });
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
