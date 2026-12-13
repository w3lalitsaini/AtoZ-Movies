import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Review from "@/models/Review";
import { requireSession } from "@/lib/security/rbac";
import { updateReviewSchema } from "@/schemas/review.schema";
import { recalculateMovieRating } from "@/services/review.service";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid review ID" },
        { status: 400 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = updateReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid update payload",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const review = await Review.findById(id);
    if (!review) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    if (review.user.toString() !== auth.session.user.id) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    if (parsed.data.rating !== undefined) review.rating = parsed.data.rating;
    if (parsed.data.title !== undefined) review.title = parsed.data.title;
    if (parsed.data.content !== undefined) review.content = parsed.data.content;

    await review.save();
    await recalculateMovieRating(review.movie);

    return NextResponse.json({ success: true, review });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
