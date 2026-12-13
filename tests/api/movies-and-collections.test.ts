import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
const mockFindOneAndUpdate = vi.fn();
const mockMovieExists = vi.fn();
const mockMovieFindByIdAndUpdate = vi.fn();
const mockUserFindById = vi.fn();
const mockUserUpdateOne = vi.fn();
const mockReviewAggregate = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

vi.mock("@/models/Movie", () => ({
  default: {
    findOneAndUpdate: (...args: unknown[]) => mockFindOneAndUpdate(...args),
    exists: (...args: unknown[]) => mockMovieExists(...args),
    findByIdAndUpdate: (...args: unknown[]) => mockMovieFindByIdAndUpdate(...args),
  },
}));

vi.mock("@/models/User", () => ({
  default: {
    findById: (...args: unknown[]) => mockUserFindById(...args),
    updateOne: (...args: unknown[]) => mockUserUpdateOne(...args),
  },
}));

vi.mock("@/models/Review", () => ({
  default: {
    aggregate: (...args: unknown[]) => mockReviewAggregate(...args),
  },
}));

import { GET as getMovieBySlug } from "@/app/api/movies/[slug]/route";
import { toggleUserCollectionItem } from "@/services/user-collection.service";
import { recalculateMovieRating } from "@/services/review.service";

describe("Movie detail rights filtering, collections & rating aggregation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/movies/[slug] strips downloadLinks and filters inactive/unsafe streamingLinks", async () => {
    mockGetServerSession.mockResolvedValue(null);
    mockFindOneAndUpdate.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          _id: "m1",
          title: "Sample",
          slug: "sample",
          streamingLinks: [
            {
              provider: "Prime Video",
              url: "https://www.primevideo.com/detail/sample",
              isActive: true,
            },
            {
              provider: "Inactive",
              url: "https://www.netflix.com/title/1",
              isActive: false,
            },
            {
              provider: "Unsafe",
              url: "http://127.0.0.1/stream",
              isActive: true,
            },
          ],
        }),
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/movies/sample");
    const res = await getMovieBySlug(req, {
      params: Promise.resolve({ slug: "sample" }),
    });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.movie.downloadLinks).toBeUndefined();
    expect(body.movie.streamingLinks).toHaveLength(1);
    expect(body.movie.streamingLinks[0].provider).toBe("Prime Video");
  });

  it("toggleUserCollectionItem rejects invalid ObjectId and missing movies", async () => {
    await expect(
      toggleUserCollectionItem("507f1f77bcf86cd799439011", "bad-id", "watchlist")
    ).rejects.toThrow("Invalid movie ID");

    mockMovieExists.mockResolvedValue(null);
    await expect(
      toggleUserCollectionItem(
        "507f1f77bcf86cd799439011",
        "507f1f77bcf86cd799439012",
        "favorites"
      )
    ).rejects.toThrow("Movie not found");
  });

  it("recalculateMovieRating aggregates approved reviews and updates Movie", async () => {
    mockReviewAggregate.mockResolvedValue([{ avgRating: 8.666, reviewCount: 3 }]);
    mockMovieFindByIdAndUpdate.mockResolvedValue({});

    const stats = await recalculateMovieRating("507f1f77bcf86cd799439012");
    expect(stats).toEqual({ avgRating: 8.7, reviewCount: 3 });
    expect(mockMovieFindByIdAndUpdate).toHaveBeenCalled();
  });
});
