import Category from "../models/Category.js";
import Movie from "../models/Movie.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listGenresAndCategories = asyncHandler(async (_req, res) => {
  const [categories, genreCounts] = await Promise.all([
    Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
    Movie.aggregate([
      { $match: { status: "active" } },
      { $unwind: "$genres" },
      { $group: { _id: "$genres", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 30 },
    ]),
  ]);

  const genres = genreCounts.map((g) => ({
    name: g._id,
    count: g.count,
  }));

  res.json({ success: true, categories, genres });
});
