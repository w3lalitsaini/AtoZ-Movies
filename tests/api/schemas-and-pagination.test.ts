import { describe, it, expect } from "vitest";
import {
  parsePaginationParams,
  resolveMovieSort,
} from "@/schemas/common.schema";
import { movieCreateSchema } from "@/schemas/movie.schema";
import { createReviewSchema } from "@/schemas/review.schema";

describe("Pagination, sort & schema validation", () => {
  it("clamps page and limit to safe bounds", () => {
    const huge = new URLSearchParams("page=-5&limit=99999");
    expect(parsePaginationParams(huge, 12, 50)).toEqual({
      page: 1,
      limit: 50,
      skip: 0,
    });

    const normal = new URLSearchParams("page=3&limit=20");
    expect(parsePaginationParams(normal, 12, 50)).toEqual({
      page: 3,
      limit: 20,
      skip: 40,
    });
  });

  it("allowlists movie sort parameters", () => {
    expect(resolveMovieSort("-rating")).toBe("-rating");
    expect(resolveMovieSort("$where")).toBe("-createdAt");
    expect(resolveMovieSort(null)).toBe("-createdAt");
  });

  it("validates rights-aware streamingLinks and rejects unsafe URLs", () => {
    const valid = movieCreateSchema.safeParse({
      title: "Inception",
      description: "A mind-bending thriller.",
      poster: "https://image.tmdb.org/t/p/w500/inception.jpg",
      releaseYear: 2010,
      category: "hollywood",
      trailerUrl: "https://www.youtube.com/embed/YoHD9XEInc0",
      streamingLinks: [
        {
          provider: "Netflix",
          url: "https://www.netflix.com/title/70131314",
          territory: "IN",
          availabilityType: "subscription",
          isActive: true,
        },
      ],
    });
    expect(valid.success).toBe(true);

    const unsafe = movieCreateSchema.safeParse({
      title: "Bad Movie",
      description: "Unsafe links.",
      poster: "https://image.tmdb.org/t/p/w500/poster.jpg",
      releaseYear: 2024,
      category: "hollywood",
      streamingLinks: [
        {
          provider: "Evil",
          url: "javascript:alert(1)",
          territory: "US",
          availabilityType: "free",
          isActive: true,
        },
      ],
    });
    expect(unsafe.success).toBe(false);
  });

  it("validates review rating bounds and ObjectId", () => {
    expect(
      createReviewSchema.safeParse({
        movieId: "not-an-id",
        rating: 8,
      }).success
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        movieId: "507f1f77bcf86cd799439011",
        rating: 11,
      }).success
    ).toBe(false);

    expect(
      createReviewSchema.safeParse({
        movieId: "507f1f77bcf86cd799439011",
        rating: 9,
        title: "Great",
        content: "Loved it.",
      }).success
    ).toBe(true);
  });
});
