import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import connectDB from "@/lib/db";
import RecommendationEvent from "@/models/RecommendationEvent";
import {
  getPersonalizedRecommendations,
  getSimilarMovies,
  getTrendingFallback,
} from "@/services/recommendation.service";

const eventSchema = z.object({
  movieId: z
    .string()
    .refine((val) => mongoose.isValidObjectId(val), "Invalid movie ID"),
  section: z.enum([
    "recommended_for_you",
    "similar_movies",
    "because_you_liked",
    "preferred_genres",
    "preferred_languages",
    "discover_new",
    "trending_fallback",
  ]),
  eventType: z.enum(["impression", "click"]),
  ruleKey: z.string().trim().max(60).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const movieId = searchParams.get("movieId");
    const rawLimit = Number.parseInt(searchParams.get("limit") || "8", 10);
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 24) : 8;

    if (movieId) {
      if (!mongoose.isValidObjectId(movieId)) {
        return NextResponse.json(
          { success: false, error: "Invalid movie ID" },
          { status: 400 }
        );
      }
      const movies = await getSimilarMovies(movieId, limit);
      return NextResponse.json({
        success: true,
        type: "similar",
        movies,
      });
    }

    const session = await getServerSession(authOptions);
    if (session?.user?.id) {
      const sections = await getPersonalizedRecommendations(
        session.user.id,
        limit
      );
      return NextResponse.json({
        success: true,
        type: "personalized",
        sections,
      });
    }

    const trending = await getTrendingFallback(limit);
    return NextResponse.json({
      success: true,
      type: "trending_fallback",
      movies: trending,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load recommendations" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = eventSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid event payload",
        },
        { status: 400 }
      );
    }

    const session = await getServerSession(authOptions);
    await connectDB();

    await RecommendationEvent.create({
      user: session?.user?.id || undefined,
      movie: parsed.data.movieId,
      section: parsed.data.section,
      eventType: parsed.data.eventType,
      ruleKey: parsed.data.ruleKey || "",
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to record recommendation event" },
      { status: 500 }
    );
  }
}
