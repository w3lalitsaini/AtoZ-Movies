import { NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import AgentConfig from "@/models/AgentConfig";
import { requireRole } from "@/lib/security/rbac";

const agentConfigUpdateSchema = z.object({
  systemEnabled: z.boolean().optional(),
  activeAgents: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  featureToggles: z
    .object({
      autoGen: z.boolean().optional(),
      autoUpdate: z.boolean().optional(),
      seoOptimization: z.boolean().optional(),
      monetization: z.boolean().optional(),
      metaImprovement: z.boolean().optional(),
      abTesting: z.boolean().optional(),
      socialDistribution: z.boolean().optional(),
      autoDelete: z.boolean().optional(),
    })
    .optional(),
  goals: z
    .object({
      trafficTarget: z.number().min(0).max(100_000_000).optional(),
      revenueTarget: z.number().min(0).max(100_000_000).optional(),
      nicheFocus: z.string().trim().min(1).max(120).optional(),
    })
    .optional(),
  schedule: z.string().trim().min(1).max(60).optional(),
});

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const config =
      (await AgentConfig.findOne()) || (await AgentConfig.create({}));
    return NextResponse.json({ success: true, config });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load agent config" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = agentConfigUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid configuration",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const config = await AgentConfig.findOneAndUpdate(
      {},
      { $set: parsed.data },
      { upsert: true, new: true }
    );

    return NextResponse.json({ success: true, config });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update agent config" },
      { status: 500 }
    );
  }
}
