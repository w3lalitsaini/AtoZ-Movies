import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import AgentLog from "@/models/AgentLog";
import AgentUsage from "@/models/AgentUsage";
import Revenue from "@/models/Revenue";
import { requireRole } from "@/lib/security/rbac";

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();

    const [usageAgg, revenueAgg, recentLogs] = await Promise.all([
      AgentUsage.aggregate([
        {
          $group: {
            _id: null,
            totalCost: { $sum: "$costEstimate" },
            totalTokens: { $sum: "$tokensUsed" },
            totalTasks: { $sum: "$taskCount" },
          },
        },
      ]),
      Revenue.aggregate([
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$amount" },
          },
        },
      ]),
      AgentLog.countDocuments(),
    ]);

    const totalCost = usageAgg[0]?.totalCost ?? 0;
    const totalRevenue = revenueAgg[0]?.totalRevenue ?? 0;
    const roi =
      totalCost > 0
        ? (((totalRevenue - totalCost) / totalCost) * 100).toFixed(1)
        : "0.0";

    return NextResponse.json({
      success: true,
      stats: {
        revenueData: [],
        totals: {
          revenue: totalRevenue.toFixed(2),
          cost: totalCost.toFixed(2),
          roi,
          totalTasks: usageAgg[0]?.totalTasks ?? 0,
          totalTokens: usageAgg[0]?.totalTokens ?? 0,
          logCount: recentLogs,
        },
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load agent stats" },
      { status: 500 }
    );
  }
}
