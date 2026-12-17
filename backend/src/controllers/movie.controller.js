import Movie from "../models/Movie.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const SORT_MAP = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  rating: { rating: -1, views: -1 },
  popular: { views: -1, createdAt: -1 },
  title: { title: 1 },
};

export const listMovies = asyncHandler(async (req, res) => {
  const {
    q = "",
    category = "",
    genre = "",
    language = "",
    year = "",
    minRating = "",
    mediaType = "",
    featured,
    trending,
    topRated,
    sort = "newest",
    page = "1",
    limit = "20",
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: "active" };

  if (q && String(q).trim()) {
    const safeRegex = new RegExp(
      String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    filter.$or = [
      { title: safeRegex },
      { director: safeRegex },
      { genres: safeRegex },
      { "cast.name": safeRegex },
    ];
  }
  if (category) filter.category = String(category);
  if (genre) filter.genres = { $regex: new RegExp(`^${String(genre)}$`, "i") };
  if (language) filter.language = { $regex: new RegExp(`^${String(language)}$`, "i") };
  if (year) filter.releaseYear = Number(year);
  if (minRating) filter.rating = { $gte: Number(minRating) };
  if (mediaType) filter.mediaType = String(mediaType);
  if (featured === "true") filter.isFeatured = true;
  if (trending === "true") filter.isTrending = true;
  if (topRated === "true") filter.isTopRated = true;

  const sortOrder = SORT_MAP[String(sort)] || SORT_MAP.newest;

  const [movies, total] = await Promise.all([
    Movie.find(filter)
      .select(
        "title slug poster backdrop description releaseYear duration rating imdbRating genres language quality category mediaType isTrending isFeatured isTopRated views reviewCount createdAt"
      )
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Movie.countDocuments(filter),
  ]);

  res.json({
    success: true,
    movies,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getMovieBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const movie = await Movie.findOneAndUpdate(
    { slug: String(slug).toLowerCase(), status: "active" },
    { $inc: { views: 1 } },
    { new: true }
  ).lean();

  if (!movie) {
    throw new ApiError(404, "Movie not found");
  }

  const related = await Movie.find({
    status: "active",
    _id: { $ne: movie._id },
    $or: [
      { category: movie.category },
      ...(movie.genres?.length ? [{ genres: { $in: movie.genres } }] : []),
    ],
  })
    .select(
      "title slug poster releaseYear rating imdbRating genres category quality language"
    )
    .sort({ rating: -1, views: -1 })
    .limit(6)
    .lean();

  res.json({ success: true, movie, related });
});

export const getSearchSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (!q) {
    return res.json({ success: true, suggestions: [] });
  }
  const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const suggestions = await Movie.find({ status: "active", title: regex })
    .select("title slug poster releaseYear category")
    .sort({ views: -1 })
    .limit(6)
    .lean();

  res.json({ success: true, suggestions });
});
