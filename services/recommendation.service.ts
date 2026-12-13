import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import User from "@/models/User";
import WatchHistory from "@/models/WatchHistory";
import Review from "@/models/Review";
import RecommendationRule from "@/models/RecommendationRule";

export interface MovieSummary {
  _id: string;
  title: string;
  slug: string;
  poster: string;
  rating: number;
  imdbRating?: number;
  genres: string[];
  releaseYear: number;
  quality: string[];
  category: string;
  language?: string;
  director?: string;
  views?: number;
  isTrending?: boolean;
}

export interface PersonalizedSections {
  recommendedForYou: MovieSummary[];
  becauseYouLiked: { anchorTitle: string; movies: MovieSummary[] } | null;
  preferredGenres: MovieSummary[];
  preferredLanguages: MovieSummary[];
  discoverSomethingNew: MovieSummary[];
  fallbackTrending: MovieSummary[];
}

const DEFAULT_RULES = [
  {
    ruleKey: "genre_similarity",
    name: "Genre Overlap",
    description: "Score candidates by shared genres with target or user preferences.",
    enabled: true,
    weight: 1.5,
  },
  {
    ruleKey: "language_match",
    name: "Language Preference",
    description: "Boost movies matching target or user preferred language.",
    enabled: true,
    weight: 1.2,
  },
  {
    ruleKey: "rating_popularity",
    name: "Rating & Popularity",
    description: "Incorporate IMDb/user rating and view popularity.",
    enabled: true,
    weight: 1.0,
  },
  {
    ruleKey: "release_recency",
    name: "Release Period Proximity",
    description: "Prefer movies from a similar release era.",
    enabled: true,
    weight: 0.8,
  },
  {
    ruleKey: "director_match",
    name: "Director & Creator Match",
    description: "Boost movies sharing the same director.",
    enabled: true,
    weight: 1.3,
  },
];

// Simple in-memory TTL cache (5 minutes)
const cache = new Map<string, { expiresAt: number; data: unknown }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry || entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown) {
  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, data });
}

export function clearRecommendationCache() {
  cache.clear();
}

export async function ensureDefaultRecommendationRules(): Promise<
  Record<string, { enabled: boolean; weight: number }>
> {
  await connectDB();
  const existing = await RecommendationRule.find().lean();
  if (existing.length === 0) {
    await RecommendationRule.insertMany(DEFAULT_RULES);
    const map: Record<string, { enabled: boolean; weight: number }> = {};
    for (const r of DEFAULT_RULES) {
      map[r.ruleKey] = { enabled: r.enabled, weight: r.weight };
    }
    return map;
  }

  const map: Record<string, { enabled: boolean; weight: number }> = {};
  for (const r of existing) {
    map[r.ruleKey] = { enabled: r.enabled, weight: r.weight };
  }
  return map;
}

export function scoreMovieSimilarity(
  target: MovieSummary,
  candidate: MovieSummary,
  rules: Record<string, { enabled: boolean; weight: number }>
): number {
  let score = 0;

  if (rules.genre_similarity?.enabled !== false) {
    const targetGenres = new Set((target.genres || []).map((g) => g.toLowerCase()));
    const overlap = (candidate.genres || []).filter((g) =>
      targetGenres.has(g.toLowerCase())
    ).length;
    score += overlap * 3 * (rules.genre_similarity?.weight ?? 1.5);
  }

  if (
    rules.language_match?.enabled !== false &&
    target.language &&
    candidate.language &&
    target.language.toLowerCase() === candidate.language.toLowerCase()
  ) {
    score += 2.5 * (rules.language_match?.weight ?? 1.2);
  }

  if (
    rules.director_match?.enabled !== false &&
    target.director &&
    candidate.director &&
    target.director.toLowerCase() === candidate.director.toLowerCase()
  ) {
    score += 3 * (rules.director_match?.weight ?? 1.3);
  }

  if (rules.release_recency?.enabled !== false) {
    const yearDiff = Math.abs((target.releaseYear || 2020) - (candidate.releaseYear || 2020));
    if (yearDiff <= 3) score += 1.5 * (rules.release_recency?.weight ?? 0.8);
    else if (yearDiff <= 8) score += 0.7 * (rules.release_recency?.weight ?? 0.8);
  }

  if (rules.rating_popularity?.enabled !== false) {
    const ratingVal = candidate.imdbRating || candidate.rating || 0;
    score += (ratingVal / 10) * 2 * (rules.rating_popularity?.weight ?? 1.0);
    if (candidate.isTrending) score += 0.8;
  }

  return score;
}

export function diversifyByGenre(
  ranked: MovieSummary[],
  limit: number,
  maxPerPrimaryGenre = 2
): MovieSummary[] {
  const result: MovieSummary[] = [];
  const deferred: MovieSummary[] = [];
  const genreCounts = new Map<string, number>();

  for (const movie of ranked) {
    if (result.length >= limit) break;
    const primary = (movie.genres?.[0] || "other").toLowerCase();
    const count = genreCounts.get(primary) ?? 0;
    if (count < maxPerPrimaryGenre) {
      result.push(movie);
      genreCounts.set(primary, count + 1);
    } else {
      deferred.push(movie);
    }
  }

  for (const movie of deferred) {
    if (result.length >= limit) break;
    result.push(movie);
  }

  return result;
}

const PUBLIC_PROJECTION =
  "title slug poster rating imdbRating genres releaseYear quality category language director views isTrending";

export async function getSimilarMovies(
  movieId: string,
  limit = 6
): Promise<MovieSummary[]> {
  const cacheKey = `similar:${movieId}:${limit}`;
  const cached = getCached<MovieSummary[]>(cacheKey);
  if (cached) return cached;

  await connectDB();
  const target = await Movie.findOne({ _id: movieId, status: "active" })
    .select(PUBLIC_PROJECTION)
    .lean();
  if (!target) return [];

  const rules = await ensureDefaultRecommendationRules();

  const candidates = await Movie.find({
    status: "active",
    _id: { $ne: target._id },
  })
    .select(PUBLIC_PROJECTION)
    .sort({ isTrending: -1, rating: -1, views: -1 })
    .limit(60)
    .lean();

  const normalizedTarget: MovieSummary = {
    ...target,
    _id: target._id.toString(),
  };

  const scored = candidates
    .map((c) => {
      const summary: MovieSummary = { ...c, _id: c._id.toString() };
      return {
        movie: summary,
        score: scoreMovieSimilarity(normalizedTarget, summary, rules),
      };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.movie);

  const diversified = diversifyByGenre(scored, limit);
  setCached(cacheKey, diversified);
  return diversified;
}

export async function getTrendingFallback(limit = 8): Promise<MovieSummary[]> {
  const cacheKey = `trending:${limit}`;
  const cached = getCached<MovieSummary[]>(cacheKey);
  if (cached) return cached;

  await connectDB();
  const rows = await Movie.find({ status: "active" })
    .select(PUBLIC_PROJECTION)
    .sort({ isTrending: -1, views: -1, rating: -1 })
    .limit(limit)
    .lean();

  const result = rows.map((r) => ({ ...r, _id: r._id.toString() }));
  setCached(cacheKey, result);
  return result;
}

export async function getPersonalizedRecommendations(
  userId: string,
  limit = 8
): Promise<PersonalizedSections> {
  const cacheKey = `personalized:${userId}:${limit}`;
  const cached = getCached<PersonalizedSections>(cacheKey);
  if (cached) return cached;

  await connectDB();
  const [user, history, reviews, rules, allActive] = await Promise.all([
    User.findById(userId)
      .select("watchlist favorites preferences")
      .lean(),
    WatchHistory.find({ user: userId })
      .sort({ viewedAt: -1 })
      .limit(20)
      .select("movie")
      .lean(),
    Review.find({ user: userId, rating: { $gte: 7 } })
      .sort({ rating: -1 })
      .limit(10)
      .select("movie rating")
      .lean(),
    ensureDefaultRecommendationRules(),
    Movie.find({ status: "active" })
      .select(PUBLIC_PROJECTION)
      .sort({ isTrending: -1, rating: -1, views: -1 })
      .limit(120)
      .lean(),
  ]);

  const activeMovies: MovieSummary[] = allActive.map((m) => ({
    ...m,
    _id: m._id.toString(),
  }));

  const seenIds = new Set<string>();
  const likedIds = new Set<string>();

  for (const id of user?.favorites || []) {
    seenIds.add(id.toString());
    likedIds.add(id.toString());
  }
  for (const id of user?.watchlist || []) {
    seenIds.add(id.toString());
  }
  for (const h of history) {
    seenIds.add(h.movie.toString());
  }
  for (const r of reviews) {
    likedIds.add(r.movie.toString());
  }

  const preferredGenres = new Set<string>(
    (user?.preferences?.favoriteGenres || []).map((g) => g.toLowerCase())
  );
  const preferredLanguages = new Set<string>(
    (user?.preferences?.preferredLanguages || []).map((l) => l.toLowerCase())
  );

  // Infer genre/language signals from liked/saved/watched movies
  const anchorMovies = activeMovies.filter(
    (m) => likedIds.has(m._id) || seenIds.has(m._id)
  );
  for (const m of anchorMovies) {
    for (const g of m.genres || []) preferredGenres.add(g.toLowerCase());
    if (m.language) preferredLanguages.add(m.language.toLowerCase());
  }

  const unseenCandidates = activeMovies.filter((m) => !seenIds.has(m._id));
  const pool = unseenCandidates.length >= limit ? unseenCandidates : activeMovies;

  const scoredForYou = pool
    .map((m) => {
      let score = 0;
      if (rules.genre_similarity?.enabled !== false) {
        const matches = (m.genres || []).filter((g) =>
          preferredGenres.has(g.toLowerCase())
        ).length;
        score += matches * 2.5 * (rules.genre_similarity?.weight ?? 1.5);
      }
      if (
        rules.language_match?.enabled !== false &&
        m.language &&
        preferredLanguages.has(m.language.toLowerCase())
      ) {
        score += 2.0 * (rules.language_match?.weight ?? 1.2);
      }
      if (rules.rating_popularity?.enabled !== false) {
        score += ((m.imdbRating || m.rating || 0) / 10) * 2;
        if (m.isTrending) score += 1;
      }
      return { movie: m, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((x) => x.movie);

  const recommendedForYou = diversifyByGenre(scoredForYou, limit);
  const usedIds = new Set(recommendedForYou.map((m) => m._id));

  let becauseYouLiked: PersonalizedSections["becauseYouLiked"] = null;
  const primaryAnchor = anchorMovies[0];
  if (primaryAnchor) {
    const similarToAnchor = pool
      .filter((m) => m._id !== primaryAnchor._id && !usedIds.has(m._id))
      .map((m) => ({
        movie: m,
        score: scoreMovieSimilarity(primaryAnchor, m, rules),
      }))
      .sort((a, b) => b.score - a.score)
      .map((x) => x.movie);
    const topSimilar = diversifyByGenre(similarToAnchor, Math.min(limit, 6));
    if (topSimilar.length > 0) {
      becauseYouLiked = {
        anchorTitle: primaryAnchor.title,
        movies: topSimilar,
      };
    }
  }

  const preferredGenresList = diversifyByGenre(
    pool.filter((m) =>
      (m.genres || []).some((g) => preferredGenres.has(g.toLowerCase()))
    ),
    limit
  );

  const preferredLanguagesList = diversifyByGenre(
    pool.filter(
      (m) => m.language && preferredLanguages.has(m.language.toLowerCase())
    ),
    limit
  );

  const discoverSomethingNew = diversifyByGenre(
    unseenCandidates
      .filter((m) => !usedIds.has(m._id))
      .sort((a, b) => (b.imdbRating || b.rating) - (a.imdbRating || a.rating)),
    limit
  );

  const fallbackTrending = activeMovies.slice(0, limit);

  const result: PersonalizedSections = {
    recommendedForYou,
    becauseYouLiked,
    preferredGenres: preferredGenresList,
    preferredLanguages: preferredLanguagesList,
    discoverSomethingNew,
    fallbackTrending,
  };

  setCached(cacheKey, result);
  return result;
}
