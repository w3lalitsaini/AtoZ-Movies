import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Review from "@/models/Review";
import { requireSession } from "@/lib/security/rbac";
import { reportReviewSchema } from "@/schemas/review.schema";

export async function POST(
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
    const parsed = reportReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid report reason",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const review = await Review.findById(id).select("reports");
    if (!review) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    const alreadyReported = (review.reports || []).some(
      (r) => r.user.toString() === auth.session.user.id
    );
    if (alreadyReported) {
      return NextResponse.json(
        { success: false, error: "You have already reported this review" },
        { status: 400 }
      );
    }

    await Review.updateOne(
      { _id: id },
      {
        $push: {
          reports: {
            user: new mongoose.Types.ObjectId(auth.session.user.id),
            reason: parsed.data.reason,
            createdAt: new Date(),
          },
        },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Review reported for moderation",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
