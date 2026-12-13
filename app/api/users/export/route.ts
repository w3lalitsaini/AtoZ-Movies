import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Review from "@/models/Review";
import WatchHistory from "@/models/WatchHistory";
import Notification from "@/models/Notification";
import { requireSession } from "@/lib/security/rbac";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const userId = auth.session.user.id;

    const [user, reviews, watchHistory, notifications] = await Promise.all([
      User.findById(userId)
        .select("-password -tokenVersion")
        .populate("watchlist", "title slug")
        .populate("favorites", "title slug")
        .lean(),
      Review.find({ user: userId })
        .populate("movie", "title slug")
        .lean(),
      WatchHistory.find({ user: userId })
        .populate("movie", "title slug")
        .sort({ viewedAt: -1 })
        .lean(),
      Notification.find({ user: userId }).sort({ createdAt: -1 }).lean(),
    ]);

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      exportedAt: new Date().toISOString(),
      data: {
        profile: user,
        reviews,
        watchHistory,
        notifications,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
