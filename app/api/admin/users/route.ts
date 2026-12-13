import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Review from "@/models/Review";
import { requireRole } from "@/lib/security/rbac";

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();

    const [users, reviewCounts] = await Promise.all([
      User.find()
        .select("-password -tokenVersion")
        .sort("-createdAt")
        .limit(200)
        .lean(),
      Review.aggregate([
        { $group: { _id: "$user", count: { $sum: 1 } } },
      ]),
    ]);

    const countMap = new Map<string, number>();
    for (const row of reviewCounts) {
      if (row._id) countMap.set(String(row._id), row.count);
    }

    const usersWithStats = users.map((user) => ({
      ...user,
      reviews: countMap.get(String(user._id)) ?? 0,
      joinedAt: user.createdAt
        ? new Date(user.createdAt).toISOString().split("T")[0]
        : "N/A",
    }));

    return NextResponse.json({ success: true, users: usersWithStats });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
