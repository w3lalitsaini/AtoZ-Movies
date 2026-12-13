import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Review from "@/models/Review";
import Movie from "@/models/Movie";
import SiteSettings from "@/models/SiteSettings";
import { hasRequiredRole, requireSession } from "@/lib/security/rbac";
import { parsePaginationParams } from "@/schemas/common.schema";
import { createReviewSchema } from "@/schemas/review.schema";
import { recalculateMovieRating } from "@/services/review.service";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const movieId = searchParams.get("movieId");
    const { page, limit, skip } = parsePaginationParams(searchParams, 10, 50);

    if (movieId && !mongoose.isValidObjectId(movieId)) {
      return NextResponse.json(
        { success: false, error: "Invalid movie ID" },
        { status: 400 }
      );
    }

    const query = movieId
      ? { movie: movieId, isApproved: true }
      : { isApproved: true };

    const [reviews, total] = await Promise.all([
      Review.find(query)
        .populate("user", "name avatar")
        .sort("-createdAt")
        .skip(skip)
        .limit(limit)
        .lean(),
      Review.countDocuments(query),
    ]);

    return NextResponse.json({ success: true, reviews, total, page, limit });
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
    const parsed = createReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid review payload",
        },
        { status: 400 }
      );
    }

    const { movieId, rating, title, content } = parsed.data;
    await connectDB();

    const movieExists = await Movie.exists({ _id: movieId, status: "active" });
    if (!movieExists) {
      return NextResponse.json(
        { success: false, error: "Movie not found" },
        { status: 404 }
      );
    }

    const existing = await Review.findOne({
      movie: movieId,
      user: auth.session.user.id,
    }).lean();
    if (existing) {
      return NextResponse.json(
        { success: false, error: "You have already reviewed this movie" },
        { status: 400 }
      );
    }

    const settings = await SiteSettings.findOne({ key: "default" }).lean();
    const autoApprove = Boolean(
      settings?.featureFlags?.autoApproveTrustedReviews
    );

    const review = await Review.create({
      movie: movieId,
      user: auth.session.user.id,
      rating,
      title,
      content,
      isApproved: autoApprove,
      status: autoApprove ? "approved" : "pending",
    });

    if (autoApprove) {
      await recalculateMovieRating(movieId);
    }

    const populated = await review.populate("user", "name avatar");
    return NextResponse.json(
      {
        success: true,
        review: populated,
        pendingModeration: !autoApprove,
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

export async function DELETE(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const reviewId = searchParams.get("id");
    if (!reviewId || !mongoose.isValidObjectId(reviewId)) {
      return NextResponse.json(
        { success: false, error: "Invalid review ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const review = await Review.findById(reviewId);
    if (!review) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    const isOwner = review.user.toString() === auth.session.user.id;
    const isModerator = hasRequiredRole(auth.session.user.role, [
      "moderator",
      "admin",
      "owner",
    ]);

    if (!isOwner && !isModerator) {
      return NextResponse.json(
        { success: false, error: "Forbidden" },
        { status: 403 }
      );
    }

    const movieId = review.movie;
    await Review.findByIdAndDelete(reviewId);
    await recalculateMovieRating(movieId);

    return NextResponse.json({ success: true, message: "Deleted" });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
