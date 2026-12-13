import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { isSafeExternalUrl } from "@/lib/security/url";
import {
  escapeRegex,
  parsePaginationParams,
  resolveMovieSort,
} from "@/schemas/common.schema";
import { movieCreateSchema } from "@/schemas/movie.schema";
import { recordAuditLog } from "@/services/audit.service";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);

    const { page, limit, skip } = parsePaginationParams(searchParams, 12, 50);
    const sort = resolveMovieSort(searchParams.get("sort"));

    const category = searchParams.get("category");
    const genre = searchParams.get("genre");
    const year = searchParams.get("year");
    const minYear = searchParams.get("minYear");
    const maxYear = searchParams.get("maxYear");
    const quality = searchParams.get("quality");
    const language = searchParams.get("language");
    const trending = searchParams.get("trending");
    const featured = searchParams.get("featured");
    const topRated = searchParams.get("topRated");
    const upcoming = searchParams.get("upcoming");
    const mediaType = searchParams.get("mediaType");
    const platform = searchParams.get("platform");
    const minRating = searchParams.get("minRating");
    const search = searchParams.get("search");

    const query: Record<string, unknown> = { status: "active" };

    if (category) query.category = category;
    if (mediaType === "movie" || mediaType === "series") {
      query.mediaType = mediaType;
    }
    if (genre) query.genres = { $in: [genre] };

    const parsedYear = year ? Number.parseInt(year, 10) : NaN;
    const parsedMinYear = minYear ? Number.parseInt(minYear, 10) : NaN;
    const parsedMaxYear = maxYear ? Number.parseInt(maxYear, 10) : NaN;

    if (Number.isFinite(parsedYear)) {
      query.releaseYear = parsedYear;
    } else if (Number.isFinite(parsedMinYear) || Number.isFinite(parsedMaxYear)) {
      const yearRange: Record<string, number> = {};
      if (Number.isFinite(parsedMinYear)) yearRange.$gte = parsedMinYear;
      if (Number.isFinite(parsedMaxYear)) yearRange.$lte = parsedMaxYear;
      query.releaseYear = yearRange;
    }

    if (quality) query.quality = { $in: [quality] };
    if (language) query.language = language;
    if (trending === "true") query.isTrending = true;
    if (featured === "true") query.isFeatured = true;
    if (topRated === "true") query.isTopRated = true;
    if (upcoming === "true") query.isUpcoming = true;
    if (platform) query.platform = new RegExp(`^${escapeRegex(platform)}$`, "i");

    const parsedMinRating = minRating ? Number.parseFloat(minRating) : NaN;
    if (Number.isFinite(parsedMinRating) && parsedMinRating >= 0 && parsedMinRating <= 10) {
      query.imdbRating = { $gte: parsedMinRating };
    }

    if (search && search.trim()) {
      query.$text = { $search: search.trim() };
    }

    const [total, rawMovies] = await Promise.all([
      Movie.countDocuments(query),
      Movie.find(query)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .select("-downloadLinks -cast -gallery")
        .lean(),
    ]);

    const movies = rawMovies.map((m) => ({
      ...m,
      streamingLinks: (m.streamingLinks || []).filter(
        (link) => link.isActive && isSafeExternalUrl(link.url)
      ),
    }));

    return NextResponse.json({
      success: true,
      movies,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = movieCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid movie payload",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const data = parsed.data;
    const slug =
      data.slug ||
      data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const movie = await Movie.create({
      ...data,
      slug,
    });

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "movie.create",
      targetType: "Movie",
      targetId: movie._id.toString(),
      metadata: { title: movie.title, slug: movie.slug },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, movie }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to create movie" },
      { status: 500 }
    );
  }
}
