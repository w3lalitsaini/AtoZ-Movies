/**
 * Publisher Agent
 * Saves AI-generated drafts to MongoDB with humanApproved: false and status: "inactive"
 * so no AI-generated content becomes public without explicit human editorial approval.
 */

import { logAgentActivity } from "../logger";
import Movie from "@/models/Movie";
import connectDB from "@/lib/db";

export interface PublicationParams {
  title: string;
  content: string;
  metadata: {
    voteAverage?: number;
    vote_average?: number;
    releaseDate?: string;
    release_date?: string;
    posterPath?: string | null;
    poster_path?: string | null;
    genres?: string[];
    trendScore?: number;
    lastAgentAction?: string;
  };
  seo: {
    title?: string;
    description?: string;
    metaDescription?: string;
  };
  type: "movie" | "blog";
}

export async function publishContent(params: PublicationParams) {
  await logAgentActivity({
    agent: "publisher",
    level: "thinking",
    action: "db_draft_save",
    details: `Saving AI draft for human review: ${params.title}`,
    reasoning: {
      thought: "AI content must remain a draft until approved by an administrator.",
      alternatives: ["Save as inactive draft", "Auto-publish (disallowed)"],
      decision: "Save as inactive draft pending human approval",
      confidence: 1.0,
    },
  });

  await connectDB();

  const slug = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const rawPoster =
    params.metadata.posterPath || params.metadata.poster_path || "";
  const poster =
    rawPoster && rawPoster.startsWith("http")
      ? rawPoster
      : rawPoster
      ? `https://image.tmdb.org/t/p/w500${rawPoster}`
      : "https://placehold.co/500x750/111/fff?text=Draft";

  const releaseDateStr =
    params.metadata.releaseDate || params.metadata.release_date || "";
  const parsedYear = releaseDateStr
    ? Number.parseInt(releaseDateStr.slice(0, 4), 10)
    : new Date().getFullYear();
  const releaseYear =
    Number.isFinite(parsedYear) && parsedYear >= 1900
      ? parsedYear
      : new Date().getFullYear();

  const imdbRating =
    params.metadata.voteAverage ?? params.metadata.vote_average ?? 0;

  const movieEntry = await Movie.findOneAndUpdate(
    { slug },
    {
      $setOnInsert: {
        slug,
        category: "hollywood",
        status: "inactive",
        humanApproved: false,
      },
      $set: {
        title: params.title,
        description: params.content,
        poster,
        releaseYear,
        imdbRating,
        genres: params.metadata.genres || [],
        metaTitle: params.seo.title || params.title,
        metaDescription:
          params.seo.metaDescription || params.seo.description || "",
      },
    },
    { upsert: true, new: true }
  );

  await logAgentActivity({
    agent: "publisher",
    level: "success",
    action: "draft_saved",
    details: `Draft saved for /movies/${slug} (awaiting human approval)`,
    metadata: { id: movieEntry._id, slug },
  });

  return movieEntry;
}
