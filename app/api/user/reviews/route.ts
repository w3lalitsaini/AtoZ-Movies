import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Review from "@/models/Review";
import { requireSession } from "@/lib/security/rbac";
import { parsePaginationParams } from "@/schemas/common.schema";

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 50);

    const [reviews, total] = await Promise.all([
      Review.find({ user: auth.session.user.id })
        .populate("movie", "title slug poster")
        .sort("-createdAt")
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments({ user: auth.session.user.id }),
    ]);

    return NextResponse.json({
      success: true,
      reviews,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
