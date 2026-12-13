import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import User from "@/models/User";
import WatchHistory from "@/models/WatchHistory";
import { requireSession } from "@/lib/security/rbac";
import { parsePaginationParams } from "@/schemas/common.schema";

const MAX_HISTORY_ITEMS = 50;

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePaginationParams(searchParams, 20, 50);

    const [items, total] = await Promise.all([
      WatchHistory.find({ user: auth.session.user.id })
        .populate({
          path: "movie",
          match: { status: "active" },
          select:
            "title slug poster releaseYear rating imdbRating genres category language quality",
        })
        .sort({ viewedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WatchHistory.countDocuments({ user: auth.session.user.id }),
    ]);

    const history = items
      .filter((entry) => entry.movie)
      .map((entry) => ({
        _id: entry._id,
        viewedAt: entry.viewedAt,
        movie: entry.movie,
      }));

    return NextResponse.json({
      success: true,
      history,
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

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const movieId = typeof body?.movieId === "string" ? body.movieId : "";

    if (!mongoose.isValidObjectId(movieId)) {
      return NextResponse.json(
        { success: false, error: "Invalid movie ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findById(auth.session.user.id)
      .select("privacy")
      .lean();
    if (user?.privacy?.trackWatchHistory === false) {
      return NextResponse.json({
        success: true,
        tracked: false,
        message: "Watch history tracking is disabled in your privacy settings",
      });
    }

    const movieExists = await Movie.exists({ _id: movieId, status: "active" });
    if (!movieExists) {
      return NextResponse.json(
        { success: false, error: "Movie not found" },
        { status: 404 }
      );
    }

    await WatchHistory.findOneAndUpdate(
      { user: auth.session.user.id, movie: movieId },
      { $set: { viewedAt: new Date() } },
      { upsert: true, new: true }
    );

    // Enforce configurable history limit (keep newest MAX_HISTORY_ITEMS)
    const count = await WatchHistory.countDocuments({
      user: auth.session.user.id,
    });
    if (count > MAX_HISTORY_ITEMS) {
      const oldest = await WatchHistory.find({ user: auth.session.user.id })
        .sort({ viewedAt: -1 })
        .skip(MAX_HISTORY_ITEMS)
        .select("_id")
        .lean();
      if (oldest.length > 0) {
        await WatchHistory.deleteMany({
          _id: { $in: oldest.map((o) => o._id) },
        });
      }
    }

    return NextResponse.json({ success: true, tracked: true });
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
    await connectDB();
    const { searchParams } = new URL(req.url);
    const clear = searchParams.get("clear") === "true";
    const movieId = searchParams.get("movieId");

    if (clear) {
      await WatchHistory.deleteMany({ user: auth.session.user.id });
      return NextResponse.json({
        success: true,
        message: "Watch history cleared",
      });
    }

    if (!movieId || !mongoose.isValidObjectId(movieId)) {
      return NextResponse.json(
        { success: false, error: "Invalid movie ID" },
        { status: 400 }
      );
    }

    await WatchHistory.deleteOne({
      user: auth.session.user.id,
      movie: movieId,
    });

    return NextResponse.json({
      success: true,
      message: "Removed from watch history",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
