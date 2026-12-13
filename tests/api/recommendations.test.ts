import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

import {
  diversifyByGenre,
  scoreMovieSimilarity,
  type MovieSummary,
} from "@/services/recommendation.service";
import { GET as getPublicRecommendations } from "@/app/api/recommendations/route";
import { GET as getAdminRecommendations } from "@/app/api/admin/recommendations/route";

const makeMovie = (overrides: Partial<MovieSummary>): MovieSummary => ({
  _id: "m1",
  title: "Movie",
  slug: "movie",
  poster: "https://image.tmdb.org/t/p/w500/p.jpg",
  rating: 8.0,
  imdbRating: 8.0,
  genres: ["Action"],
  releaseYear: 2023,
  quality: ["1080p"],
  category: "hollywood",
  language: "English",
  director: "Nolan",
  ...overrides,
});

describe("Recommendation engine & APIs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scores genre, language, and director overlap higher and respects disabled rules", () => {
    const target = makeMovie({
      _id: "t1",
      genres: ["Sci-Fi", "Thriller"],
      language: "English",
      director: "Christopher Nolan",
      releaseYear: 2020,
    });

    const strongMatch = makeMovie({
      _id: "c1",
      genres: ["Sci-Fi", "Thriller"],
      language: "English",
      director: "Christopher Nolan",
      releaseYear: 2021,
    });

    const weakMatch = makeMovie({
      _id: "c2",
      genres: ["Comedy"],
      language: "Hindi",
      director: "Other",
      releaseYear: 2005,
    });

    const allEnabled = {
      genre_similarity: { enabled: true, weight: 1.5 },
      language_match: { enabled: true, weight: 1.2 },
      director_match: { enabled: true, weight: 1.3 },
      release_recency: { enabled: true, weight: 0.8 },
      rating_popularity: { enabled: true, weight: 1.0 },
    };

    const sStrong = scoreMovieSimilarity(target, strongMatch, allEnabled);
    const sWeak = scoreMovieSimilarity(target, weakMatch, allEnabled);
    expect(sStrong).toBeGreaterThan(sWeak);

    const genreDisabled = {
      ...allEnabled,
      genre_similarity: { enabled: false, weight: 1.5 },
    };
    const sNoGenre = scoreMovieSimilarity(target, strongMatch, genreDisabled);
    expect(sNoGenre).toBeLessThan(sStrong);
  });

  it("diversifies ranked movies by primary genre", () => {
    const ranked = [
      makeMovie({ _id: "1", genres: ["Action"] }),
      makeMovie({ _id: "2", genres: ["Action"] }),
      makeMovie({ _id: "3", genres: ["Action"] }),
      makeMovie({ _id: "4", genres: ["Drama"] }),
      makeMovie({ _id: "5", genres: ["Sci-Fi"] }),
    ];

    const result = diversifyByGenre(ranked, 4, 2);
    expect(result).toHaveLength(4);
    expect(result.map((m) => m._id)).toEqual(["1", "2", "4", "5"]);
  });

  it("rejects invalid movieId on GET /api/recommendations", async () => {
    const req = new NextRequest("http://localhost:3000/api/recommendations?movieId=invalid");
    const res = await getPublicRecommendations(req);
    expect(res.status).toBe(400);
  });

  it("protects GET /api/admin/recommendations with RBAC", async () => {
    mockGetServerSession.mockResolvedValue(null);
    expect((await getAdminRecommendations()).status).toBe(401);

    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });
    expect((await getAdminRecommendations()).status).toBe(403);
  });
});
