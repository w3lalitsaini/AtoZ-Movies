import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import {
  escapeRegex,
  parsePaginationParams,
  resolveMovieSort,
} from "@/schemas/common.schema";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);

    const q = searchParams.get("q")?.trim();
    const genre = searchParams.get("genre");
    const year = searchParams.get("year");
    const language = searchParams.get("language");
    const rating = searchParams.get("rating");
    const quality = searchParams.get("quality");
    const category = searchParams.get("category");
    const platform = searchParams.get("platform");
    const mediaType = searchParams.get("mediaType");

    const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);
    const sortParam = searchParams.get("sort");

    const query: Record<string, unknown> = { status: "active" };

    if (q) {
      query.$text = { $search: q };
    }
    if (genre) query.genres = { $in: [genre] };
    if (category) query.category = category;
    if (mediaType === "movie" || mediaType === "series") {
      query.mediaType = mediaType;
    }

    const parsedYear = year ? Number.parseInt(year, 10) : NaN;
    if (Number.isFinite(parsedYear)) {
      query.releaseYear = parsedYear;
    }

    if (language) query.language = language;

    const parsedRating = rating ? Number.parseFloat(rating) : NaN;
    if (Number.isFinite(parsedRating) && parsedRating >= 0 && parsedRating <= 10) {
      query.rating = { $gte: parsedRating };
    }

    if (quality) query.quality = { $in: [quality] };
    if (platform) query.platform = new RegExp(`^${escapeRegex(platform)}$`, "i");

    const sortClause =
      q && !sortParam
        ? ({ score: { $meta: "textScore" } } as const)
        : resolveMovieSort(sortParam);

    const [total, movies] = await Promise.all([
      Movie.countDocuments(query),
      Movie.find(query)
        .sort(sortClause)
        .skip(skip)
        .limit(limit)
        .select(
          "title slug poster rating imdbRating genres releaseYear quality category language mediaType platform"
        )
        .lean(),
    ]);

    return NextResponse.json({
      success: true,
      movies,
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
