import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import User from "@/models/User";
import Review from "@/models/Review";
import RecommendationEvent from "@/models/RecommendationEvent";
import { requireRole } from "@/lib/security/rbac";

export async function GET(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const rawDays = Number.parseInt(searchParams.get("days") || "30", 10);
    const days = [7, 30, 90].includes(rawDays) ? rawDays : 30;
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      totalMovies,
      totalReviews,
      viewsAgg,
      ratingAgg,
      topMovies,
      categoryAgg,
      recStats,
      dailyUsers,
      dailyMovies,
      recentMovies,
      recentUsers,
      recentReviews,
    ] = await Promise.all([
      User.countDocuments(),
      Movie.countDocuments({ status: "active" }),
      Review.countDocuments(),
      Movie.aggregate([{ $group: { _id: null, totalViews: { $sum: "$views" } } }]),
      Review.aggregate([
        { $match: { isApproved: true } },
        { $group: { _id: null, avgRating: { $avg: "$rating" } } },
      ]),
      Movie.find({ status: "active" })
        .sort({ views: -1 })
        .limit(5)
        .select("title views category")
        .lean(),
      Movie.aggregate([
        { $match: { status: "active" } },
        { $group: { _id: "$category", count: { $sum: 1 } } },
      ]),
      RecommendationEvent.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: "$eventType", count: { $sum: 1 } } },
      ]),
      User.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Movie.aggregate([
        { $match: { createdAt: { $gte: since } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Movie.find().sort({ createdAt: -1 }).limit(2).select("title createdAt").lean(),
      User.find().sort({ createdAt: -1 }).limit(2).select("name createdAt").lean(),
      Review.find()
        .sort({ createdAt: -1 })
        .limit(2)
        .populate("movie", "title")
        .select("rating createdAt movie")
        .lean(),
    ]);

    const totalViews = viewsAgg[0]?.totalViews || 0;
    const avgRating = ratingAgg[0]?.avgRating
      ? Math.round(ratingAgg[0].avgRating * 10) / 10
      : 0;

    const userMap = new Map<string, number>();
    for (const u of dailyUsers) userMap.set(u._id, u.count);
    const movieMap = new Map<string, number>();
    for (const m of dailyMovies) movieMap.set(m._id, m.count);

    const allDates = Array.from(
      new Set([...userMap.keys(), ...movieMap.keys()])
    ).sort();

    const timelineData = allDates.map((date) => ({
      month: date,
      users: userMap.get(date) ?? 0,
      movies: movieMap.get(date) ?? 0,
    }));

    const recImpressions =
      recStats.find((r) => r._id === "impression")?.count ?? 0;
    const recClicks = recStats.find((r) => r._id === "click")?.count ?? 0;

    const categories = categoryAgg
      .map((c) => ({
        label: String(c._id || "other").replace("-", " "),
        count: c.count,
        pct: totalMovies > 0 ? Math.round((c.count / totalMovies) * 100) : 0,
        color:
          c._id === "bollywood"
            ? "#e50914"
            : c._id === "hollywood"
            ? "#1a4a8a"
            : c._id === "south-hindi"
            ? "#7b2d8b"
            : c._id === "dual-audio"
            ? "#1a6b3a"
            : "#8a4a1a",
      }))
      .sort((a, b) => b.count - a.count);

    const recentActivity = [
      ...recentMovies.map((m) => ({
        type: "movie",
        text: `Movie added: ${m.title}`,
        time: new Date(m.createdAt).toLocaleDateString(),
      })),
      ...recentUsers.map((u) => ({
        type: "user",
        text: `User registered: ${u.name}`,
        time: new Date(u.createdAt).toLocaleDateString(),
      })),
      ...recentReviews.map((r) => ({
        type: "review",
        text: `Review on: ${(r.movie as { title?: string })?.title || "Movie"} (${r.rating}/10)`,
        time: new Date(r.createdAt).toLocaleDateString(),
      })),
    ];

    return NextResponse.json({
      success: true,
      days,
      stats: {
        totalViews,
        activeUsers: totalUsers,
        moviesAdded: totalMovies,
        totalReviews,
        avgRating,
        recImpressions,
        recClicks,
      },
      monthlyData: timelineData,
      topMovies,
      categories,
      recentActivity,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
