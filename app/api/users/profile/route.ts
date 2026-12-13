import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Review from "@/models/Review";
import WatchHistory from "@/models/WatchHistory";
import Notification from "@/models/Notification";
import BlogComment from "@/models/BlogComment";
import { requireSession } from "@/lib/security/rbac";
import { isSafeExternalUrl } from "@/lib/security/url";
import { recalculateMovieRating } from "@/services/review.service";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  bio: z.string().trim().max(500).optional(),
  avatar: z
    .string()
    .trim()
    .refine((val) => val === "" || isSafeExternalUrl(val), "Invalid avatar URL")
    .optional(),
  preferences: z
    .object({
      favoriteGenres: z.array(z.string().trim().max(40)).max(15).optional(),
      preferredLanguages: z.array(z.string().trim().max(40)).max(10).optional(),
      notifications: z
        .object({
          emailReleases: z.boolean().optional(),
          emailModeration: z.boolean().optional(),
          inAppEnabled: z.boolean().optional(),
        })
        .optional(),
    })
    .optional(),
  privacy: z
    .object({
      trackWatchHistory: z.boolean().optional(),
      showProfilePublicly: z.boolean().optional(),
    })
    .optional(),
});

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const user = await User.findById(auth.session.user.id)
      .select(
        "name email avatar bio role watchlist favorites preferences privacy createdAt"
      )
      .lean();

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    const [reviewsCount, historyCount] = await Promise.all([
      Review.countDocuments({ user: auth.session.user.id }),
      WatchHistory.countDocuments({ user: auth.session.user.id }),
    ]);

    return NextResponse.json({
      success: true,
      user: {
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        bio: user.bio || "",
        role: user.role,
        preferences: user.preferences,
        privacy: user.privacy,
        joinedAt: user.createdAt,
      },
      stats: {
        watchlist: user.watchlist?.length || 0,
        favorites: user.favorites?.length || 0,
        reviews: reviewsCount,
        history: historyCount,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid profile data",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const updateFields: Record<string, unknown> = { name: parsed.data.name };
    if (parsed.data.bio !== undefined) updateFields.bio = parsed.data.bio;
    if (parsed.data.avatar !== undefined) updateFields.avatar = parsed.data.avatar;
    if (parsed.data.preferences !== undefined) {
      updateFields.preferences = parsed.data.preferences;
    }
    if (parsed.data.privacy !== undefined) {
      updateFields.privacy = parsed.data.privacy;
    }

    const user = await User.findByIdAndUpdate(
      auth.session.user.id,
      { $set: updateFields },
      { returnDocument: "after" }
    ).select("name bio avatar");

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Profile updated successfully",
      user: { name: user.name, bio: user.bio, avatar: user.avatar },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const userId = auth.session.user.id;

    const userReviews = await Review.find({ user: userId })
      .select("movie")
      .lean();
    const affectedMovieIds = [
      ...new Set(userReviews.map((r) => r.movie.toString())),
    ];

    const deletedUser = await User.findByIdAndDelete(userId);
    if (!deletedUser) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    await Promise.all([
      Review.deleteMany({ user: userId }),
      BlogComment.deleteMany({ user: userId }),
      WatchHistory.deleteMany({ user: userId }),
      Notification.deleteMany({ user: userId }),
    ]);

    await Promise.all(
      affectedMovieIds.map((movieId) => recalculateMovieRating(movieId))
    );

    return NextResponse.json({
      success: true,
      message: "Account and personal data deleted successfully",
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
