import { describe, it, expect } from "vitest";
import {
  buildArticleJsonLd,
  buildMovieJsonLd,
  buildWebsiteJsonLd,
  getSiteUrl,
} from "@/lib/seo";

describe("SEO & JSON-LD helpers", () => {
  it("uses SITE_URL when configured without trailing slash", () => {
    const prev = process.env.SITE_URL;
    process.env.SITE_URL = "https://atozmovies.in/";
    expect(getSiteUrl()).toBe("https://atozmovies.in");
    if (prev === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = prev;
  });

  it("builds Movie JSON-LD and omits AggregateRating when reviewCount is 0", () => {
    const noReviews = buildMovieJsonLd({
      title: "Dune",
      slug: "dune",
      description: "Sci-fi epic",
      poster: "https://image.tmdb.org/t/p/w500/dune.jpg",
      releaseYear: 2021,
      reviewCount: 0,
      rating: 0,
    });
    expect(noReviews["@type"]).toBe("Movie");
    expect(noReviews.aggregateRating).toBeUndefined();

    const withReviews = buildMovieJsonLd({
      title: "Breaking Bad",
      slug: "breaking-bad",
      description: "Series",
      poster: "https://image.tmdb.org/t/p/w500/bb.jpg",
      releaseYear: 2008,
      mediaType: "series",
      reviewCount: 12,
      rating: 9.5,
    });
    expect(withReviews["@type"]).toBe("TVSeries");
    expect(withReviews.aggregateRating).toBeDefined();
  });

  it("builds WebSite and Article JSON-LD", () => {
    const site = buildWebsiteJsonLd();
    expect(site["@type"]).toBe("WebSite");

    const article = buildArticleJsonLd({
      title: "Top Films",
      slug: "top-films",
      excerpt: "Summary",
      createdAt: "2026-01-01T00:00:00.000Z",
    });
    expect(article["@type"]).toBe("Article");
    expect(article.headline).toBe("Top Films");
  });
});
