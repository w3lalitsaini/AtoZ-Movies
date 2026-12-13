import { NextRequest } from "next/server";
import { Redis } from "ioredis";
import { requireRole } from "@/lib/security/rbac";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  if (!process.env.REDIS_URL) {
    return new Response(
      `data: ${JSON.stringify({ type: "unavailable", reason: "Redis not configured" })}\n\n`,
      {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
        },
      }
    );
  }

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();
      const sub = new Redis(process.env.REDIS_URL as string);

      try {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "connected" })}\n\n`)
        );

        await sub.subscribe("agent-logs");
        sub.on("message", (channel, message) => {
          if (channel === "agent-logs") {
            try {
              controller.enqueue(encoder.encode(`data: ${message}\n\n`));
            } catch {
              // Stream already closed
            }
          }
        });

        req.signal.addEventListener("abort", () => {
          sub.quit();
          try {
            controller.close();
          } catch {
            // Already closed
          }
        });
      } catch {
        sub.quit();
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
      Connection: "keep-alive",
    },
  });
}
