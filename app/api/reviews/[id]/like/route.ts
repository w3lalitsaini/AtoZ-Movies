import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Review from "@/models/Review";
import { requireSession } from "@/lib/security/rbac";

export async function POST(
  _req: NextRequest,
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

    await connectDB();
    const review = await Review.findById(id).select("likedBy likes isApproved");
    if (!review || !review.isApproved) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    const userId = auth.session.user.id;
    const alreadyLiked = (review.likedBy || []).some(
      (u) => u.toString() === userId
    );
    const userObjId = new mongoose.Types.ObjectId(userId);

    const updated = await Review.findByIdAndUpdate(
      id,
      alreadyLiked
        ? { $pull: { likedBy: userObjId }, $inc: { likes: -1 } }
        : { $addToSet: { likedBy: userObjId }, $inc: { likes: 1 } },
      { new: true }
    ).select("likes likedBy");

    return NextResponse.json({
      success: true,
      liked: !alreadyLiked,
      likes: Math.max(0, updated?.likes ?? 0),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
