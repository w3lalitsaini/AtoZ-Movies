import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import RecommendationEvent from "@/models/RecommendationEvent";
import RecommendationRule from "@/models/RecommendationRule";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/services/audit.service";
import {
  clearRecommendationCache,
  ensureDefaultRecommendationRules,
} from "@/services/recommendation.service";

const updateRuleSchema = z.object({
  ruleKey: z.string().trim().min(1).max(60),
  enabled: z.boolean().optional(),
  weight: z.number().min(0).max(5).optional(),
});

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    await ensureDefaultRecommendationRules();

    const [rules, eventStats] = await Promise.all([
      RecommendationRule.find().sort({ ruleKey: 1 }).lean(),
      RecommendationEvent.aggregate([
        {
          $group: {
            _id: { section: "$section", eventType: "$eventType" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const sectionStats: Record<
      string,
      { impressions: number; clicks: number; ctr: number }
    > = {};

    for (const row of eventStats) {
      const section = row._id?.section || "unknown";
      const type = row._id?.eventType;
      if (!sectionStats[section]) {
        sectionStats[section] = { impressions: 0, clicks: 0, ctr: 0 };
      }
      if (type === "impression") sectionStats[section].impressions = row.count;
      if (type === "click") sectionStats[section].clicks = row.count;
    }

    for (const key of Object.keys(sectionStats)) {
      const s = sectionStats[key];
      s.ctr =
        s.impressions > 0
          ? Number(((s.clicks / s.impressions) * 100).toFixed(2))
          : 0;
    }

    return NextResponse.json({
      success: true,
      rules,
      sectionStats,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load recommendation analytics" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = updateRuleSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid rule update",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const update: Record<string, unknown> = {
      updatedBy: auth.session.user.id,
    };
    if (parsed.data.enabled !== undefined) update.enabled = parsed.data.enabled;
    if (parsed.data.weight !== undefined) update.weight = parsed.data.weight;

    const rule = await RecommendationRule.findOneAndUpdate(
      { ruleKey: parsed.data.ruleKey },
      { $set: update },
      { new: true }
    );

    if (!rule) {
      return NextResponse.json(
        { success: false, error: "Rule not found" },
        { status: 404 }
      );
    }

    clearRecommendationCache();

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "recommendation_rule.update",
      targetType: "RecommendationRule",
      targetId: rule._id.toString(),
      metadata: {
        ruleKey: rule.ruleKey,
        enabled: rule.enabled,
        weight: rule.weight,
      },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, rule });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update rule" },
      { status: 500 }
    );
  }
}
