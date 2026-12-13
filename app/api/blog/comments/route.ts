import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import Blog from "@/models/Blog";
import BlogComment from "@/models/BlogComment";
import { requireSession } from "@/lib/security/rbac";
import { parsePaginationParams } from "@/schemas/common.schema";

const createCommentSchema = z.object({
  blogId: z
    .string()
    .refine((val) => mongoose.isValidObjectId(val), "Invalid blog ID"),
  content: z
    .string()
    .trim()
    .min(2, "Comment must be at least 2 characters")
    .max(2000, "Comment is too long"),
});

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const blogId = searchParams.get("blogId");
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 50);

    if (blogId && !mongoose.isValidObjectId(blogId)) {
      return NextResponse.json(
        { success: false, error: "Invalid blog ID" },
        { status: 400 }
      );
    }

    const query = blogId
      ? { blog: blogId, isApproved: true }
      : { isApproved: true };

    const [comments, total] = await Promise.all([
      BlogComment.find(query)
        .populate("user", "name avatar")
        .sort("-createdAt")
        .skip(skip)
        .limit(limit)
        .lean(),
      BlogComment.countDocuments(query),
    ]);

    return NextResponse.json({ success: true, comments, total, page, limit });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = createCommentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid comment",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const blogExists = await Blog.exists({
      _id: parsed.data.blogId,
      status: "published",
    });
    if (!blogExists) {
      return NextResponse.json(
        { success: false, error: "Blog post not found" },
        { status: 404 }
      );
    }

    const comment = await BlogComment.create({
      blog: parsed.data.blogId,
      user: auth.session.user.id,
      content: parsed.data.content,
      isApproved: false,
    });

    const populated = await comment.populate("user", "name avatar");
    return NextResponse.json(
      {
        success: true,
        comment: populated,
        pendingModeration: true,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
