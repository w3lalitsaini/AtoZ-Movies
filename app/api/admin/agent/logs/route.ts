import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import AgentLog from "@/models/AgentLog";
import { requireRole } from "@/lib/security/rbac";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  const { searchParams } = new URL(req.url);
  if (searchParams.get("format") === "json") {
    try {
      await connectDB();
      const logs = await AgentLog.find()
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
      return NextResponse.json({ success: true, logs });
    } catch {
      return NextResponse.json(
        { success: false, error: "Failed to load logs" },
        { status: 500 }
      );
    }
  }

  // MongoDB-backed SSE stream (no Redis required)
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      try {
        await connectDB();
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`)
        );

        const recent = await AgentLog.find()
          .sort({ createdAt: -1 })
          .limit(20)
          .lean();

        for (const entry of recent.reverse()) {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(entry)}\n\n`)
          );
        }

        controller.close();
      } catch {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
    },
  });
}
