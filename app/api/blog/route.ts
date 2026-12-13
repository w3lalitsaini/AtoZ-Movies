import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import connectDB from "@/lib/db";
import Blog from "@/models/Blog";
import { authOptions } from "@/lib/auth";
import { hasRequiredRole, requireRole } from "@/lib/security/rbac";
import { isSafeExternalUrl } from "@/lib/security/url";
import { parsePaginationParams } from "@/schemas/common.schema";

const blogCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Invalid slug")
    .max(220)
    .optional(),
  excerpt: z.string().trim().min(1, "Excerpt is required").max(500),
  content: z.string().trim().min(1, "Content is required").max(100000),
  featuredImage: z
    .string()
    .trim()
    .refine((v) => v === "" || isSafeExternalUrl(v), "Invalid featured image URL")
    .optional()
    .default(""),
  tags: z.array(z.string().trim().max(40)).max(20).optional().default([]),
  category: z.string().trim().max(60).optional().default("general"),
  status: z.enum(["draft", "published"]).optional().default("draft"),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
  canonicalUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || isSafeExternalUrl(v), "Invalid canonical URL")
    .optional()
    .default(""),
  humanApproved: z.boolean().optional().default(true),
});

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePaginationParams(searchParams, 9, 50);
    const tag = searchParams.get("tag");
    const category = searchParams.get("category");
    const search = searchParams.get("search");

    const session = await getServerSession(authOptions);
    const canViewDrafts = hasRequiredRole(session?.user?.role, [
      "moderator",
      "admin",
      "owner",
    ]);
    const query: Record<string, unknown> = canViewDrafts
      ? {}
      : { status: "published" };

    if (tag) query.tags = { $in: [tag] };
    if (category) query.category = category;
    if (search) query.$text = { $search: search };

    const [total, posts] = await Promise.all([
      Blog.countDocuments(query),
      Blog.find(query)
        .populate("author", "name avatar")
        .sort(search ? { score: { $meta: "textScore" } } : "-createdAt")
        .skip(skip)
        .limit(limit)
        .select("-content")
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      posts,
      total,
      pages: Math.ceil(total / limit),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["moderator", "admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = blogCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid blog payload",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const data = parsed.data;
    const slug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const post = await Blog.create({
      ...data,
      slug,
      author: auth.session.user.id,
    });

    return NextResponse.json({ success: true, post }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
