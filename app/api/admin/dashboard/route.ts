import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import User from "@/models/User";
import Review from "@/models/Review";
import Blog from "@/models/Blog";
import AuditLog from "@/models/AuditLog";
import { requireRole } from "@/lib/security/rbac";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireRole(["moderator", "admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();

    const [
      movies,
      series,
      users,
      verifiedUsers,
      reviews,
      pendingReviews,
      blogs,
      publishedBlogs,
      recentMoviesRaw,
      recentUsersRaw,
      reviewCounts,
      recentAuditLogs,
    ] = await Promise.all([
      Movie.countDocuments({ mediaType: { $ne: "series" } }),
      Movie.countDocuments({ mediaType: "series" }),
      User.countDocuments(),
      User.countDocuments({ isVerified: true }),
      Review.countDocuments(),
      Review.countDocuments({ isApproved: false, status: { $ne: "rejected" } }),
      Blog.countDocuments(),
      Blog.countDocuments({ status: "published" }),
      Movie.find().sort({ createdAt: -1 }).limit(5).lean(),
      User.find()
        .select("name email createdAt")
        .sort({ createdAt: -1 })
        .limit(4)
        .lean(),
      Review.aggregate([{ $group: { _id: "$user", count: { $sum: 1 } } }]),
      AuditLog.find().sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    const reviewCountMap = new Map<string, number>();
    for (const row of reviewCounts) {
      if (row._id) reviewCountMap.set(String(row._id), row.count);
    }

    const recentMovies = recentMoviesRaw.map((m) => ({
      title: m.title,
      category: m.category || "Unknown",
      date: m.createdAt ? new Date(m.createdAt).toISOString().split("T")[0] : "N/A",
      views: m.views || 0,
      rating: m.rating || 0,
    }));

    const recentUsers = recentUsersRaw.map((u) => ({
      name: u.name,
      email: u.email,
      joined: u.createdAt ? new Date(u.createdAt).toISOString().split("T")[0] : "N/A",
      reviews: reviewCountMap.get(String(u._id)) ?? 0,
    }));

    return NextResponse.json({
      success: true,
      stats: {
        movies,
        series,
        users,
        verifiedUsers,
        reviews,
        pendingReviews,
        blogs,
        publishedBlogs,
      },
      recentMovies,
      recentUsers,
      recentAuditLogs,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
