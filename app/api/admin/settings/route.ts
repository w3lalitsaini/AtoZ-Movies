import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import SiteSettings from "@/models/SiteSettings";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { isSafeExternalUrl } from "@/lib/security/url";
import { recordAuditLog } from "@/services/audit.service";

const optionalUrl = z
  .string()
  .trim()
  .refine((v) => v === "" || isSafeExternalUrl(v), "Invalid URL")
  .optional();

const settingsSchema = z.object({
  siteName: z.string().trim().min(1).max(80).optional(),
  tagline: z.string().trim().max(200).optional(),
  logoUrl: optionalUrl,
  faviconUrl: z.string().trim().max(300).optional(),
  contactEmail: z.string().trim().email().or(z.literal("")).optional(),
  socialLinks: z
    .object({
      twitter: optionalUrl,
      instagram: optionalUrl,
      youtube: optionalUrl,
      telegram: optionalUrl,
    })
    .optional(),
  seoDefaults: z
    .object({
      metaTitle: z.string().trim().max(160).optional(),
      metaDescription: z.string().trim().max(320).optional(),
      ogImage: optionalUrl,
    })
    .optional(),
  featureFlags: z
    .object({
      recommendationsEnabled: z.boolean().optional(),
      aiAssistantEnabled: z.boolean().optional(),
      autoApproveTrustedReviews: z.boolean().optional(),
      maintenanceMode: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const settings =
      (await SiteSettings.findOne({ key: "default" }).lean()) ||
      (await SiteSettings.create({ key: "default" }));

    return NextResponse.json({ success: true, settings });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load site settings" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = settingsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid settings payload",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const settings = await SiteSettings.findOneAndUpdate(
      { key: "default" },
      { $set: parsed.data },
      { upsert: true, new: true }
    );

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "site_settings.update",
      targetType: "SiteSettings",
      targetId: settings._id.toString(),
      metadata: parsed.data as Record<string, unknown>,
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, settings });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to save settings" },
      { status: 500 }
    );
  }
}
