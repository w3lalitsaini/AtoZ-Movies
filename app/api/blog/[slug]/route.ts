import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import connectDB from "@/lib/db";
import Blog from "@/models/Blog";
import { authOptions } from "@/lib/auth";
import { hasRequiredRole, requireRole } from "@/lib/security/rbac";
import { isSafeExternalUrl } from "@/lib/security/url";

const blogUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  excerpt: z.string().trim().min(1).max(500).optional(),
  content: z.string().trim().min(1).max(100000).optional(),
  featuredImage: z
    .string()
    .trim()
    .refine((v) => v === "" || isSafeExternalUrl(v), "Invalid featured image URL")
    .optional(),
  tags: z.array(z.string().trim().max(40)).max(20).optional(),
  category: z.string().trim().max(60).optional(),
  status: z.enum(["draft", "published"]).optional(),
  metaTitle: z.string().trim().max(160).optional(),
  metaDescription: z.string().trim().max(320).optional(),
  canonicalUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || isSafeExternalUrl(v), "Invalid canonical URL")
    .optional(),
  humanApproved: z.boolean().optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await connectDB();
    const { slug } = await context.params;
    const session = await getServerSession(authOptions);
    const canViewDrafts = hasRequiredRole(session?.user?.role, [
      "moderator",
      "admin",
      "owner",
    ]);

    const post = canViewDrafts
      ? await Blog.findOne({ slug }).populate("author", "name avatar").lean()
      : await Blog.findOneAndUpdate(
          { slug, status: "published" },
          { $inc: { views: 1 } },
          { new: true }
        )
          .populate("author", "name avatar")
          .lean();

    if (!post) {
      return NextResponse.json(
        { success: false, error: "Post not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, post });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["moderator", "admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { slug } = await context.params;
    const raw = await req.json().catch(() => null);
    const parsed = blogUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid blog update",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const post = await Blog.findOneAndUpdate(
      { slug },
      { $set: parsed.data },
      { new: true }
    );
    if (!post) {
      return NextResponse.json(
        { success: false, error: "Not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, post });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { slug } = await context.params;
    const post = await Blog.findOneAndDelete({ slug });
    if (!post) {
      return NextResponse.json(
        { success: false, error: "Not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: "Deleted" });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
