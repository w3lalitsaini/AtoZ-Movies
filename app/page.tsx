import { Metadata } from "next";
import { getSiteUrl } from "@/lib/seo";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import Blog from "@/models/Blog";
import "@/models/User";
import HeroSection, { type HeroMovie } from "@/components/home/HeroSection";
import TrendingMovies from "@/components/home/TrendingMovies";
import LatestUploads from "@/components/home/LatestUploads";
import MovieCategories from "@/components/home/MovieCategories";
import TopRated from "@/components/home/TopRated";
import RecommendedSection from "@/components/home/RecommendedSection";
import PopularGenres from "@/components/home/PopularGenres";
import BlogSection, { type BlogPostSummary } from "@/components/home/BlogSection";
import NewsletterSection from "@/components/home/NewsletterSection";
import AdUnit from "@/components/ui/AdUnit";
import type { MovieSummary } from "@/services/recommendation.service";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "AtoZ Movies – Your Ultimate Movie Destination",
  description:
    "Discover Bollywood, Hollywood, South Hindi Dubbed movies and web series.",
  alternates: {
    canonical: getSiteUrl(),
  },
};

function serializeMovie(raw: unknown): HeroMovie {
  const doc = raw as Record<string, unknown>;
  return {
    _id: String(doc._id),
    title: String(doc.title ?? ""),
    slug: String(doc.slug ?? ""),
    poster: typeof doc.poster === "string" ? doc.poster : "",
    backdrop: typeof doc.backdrop === "string" ? doc.backdrop : undefined,
    description: typeof doc.description === "string" ? doc.description : undefined,
    duration: typeof doc.duration === "number" ? doc.duration : undefined,
    releaseYear: typeof doc.releaseYear === "number" ? doc.releaseYear : 0,
    rating: typeof doc.rating === "number" ? doc.rating : 0,
    genres: Array.isArray(doc.genres) ? (doc.genres as string[]) : [],
    category: typeof doc.category === "string" ? doc.category : "",
    quality: Array.isArray(doc.quality) ? (doc.quality as string[]) : [],
    language: typeof doc.language === "string" ? doc.language : undefined,
  };
}

async function getHomePageData() {
  if (!process.env.MONGODB_URI) {
    return {
      heroMovies: [] as HeroMovie[],
      trendingMovies: [] as MovieSummary[],
      latestMovies: [] as MovieSummary[],
      topRatedMovies: [] as MovieSummary[],
      blogPosts: [] as BlogPostSummary[],
    };
  }

  try {
    await connectDB();

    const movieFields =
      "title slug poster backdrop description duration releaseYear rating genres category quality language";

    const [featuredRaw, trendingRaw, latestRaw, topRatedRaw, blogsRaw] =
      await Promise.all([
        Movie.find({
          status: "active",
          category: { $ne: "web-series" },
          isFeatured: true,
        })
          .select(movieFields)
          .sort({ createdAt: -1 })
          .limit(5)
          .lean(),
        Movie.find({ status: "active", isTrending: true })
          .select(movieFields)
          .sort({ views: -1, createdAt: -1 })
          .limit(8)
          .lean(),
        Movie.find({ status: "active" })
          .select(movieFields)
          .sort({ createdAt: -1 })
          .limit(6)
          .lean(),
        Movie.find({ status: "active" })
          .select(movieFields)
          .sort({ rating: -1, views: -1 })
          .limit(8)
          .lean(),
        Blog.find({ status: "published" })
          .select("title slug excerpt featuredImage category author createdAt")
          .populate("author", "name")
          .sort({ createdAt: -1 })
          .limit(3)
          .lean(),
      ]);

    const heroMoviesFallback = latestRaw.filter(
      (m) => (m as { category?: string }).category !== "web-series"
    );
    const heroSource =
      featuredRaw.length > 0
        ? featuredRaw
        : heroMoviesFallback.length > 0
        ? heroMoviesFallback.slice(0, 5)
        : latestRaw.slice(0, 5);

    const trendingSource =
      trendingRaw.length > 0 ? trendingRaw : latestRaw;

    const blogPosts: BlogPostSummary[] = blogsRaw.map((p) => {
      const doc = p as unknown as Record<string, unknown>;
      const authorObj = doc.author as { name?: string } | undefined;
      return {
        _id: String(doc._id),
        title: String(doc.title ?? ""),
        slug: String(doc.slug ?? ""),
        excerpt: String(doc.excerpt ?? ""),
        featuredImage:
          typeof doc.featuredImage === "string" ? doc.featuredImage : undefined,
        category: String(doc.category ?? "News"),
        author: authorObj?.name ? { name: authorObj.name } : undefined,
        createdAt:
          doc.createdAt instanceof Date
            ? doc.createdAt.toISOString()
            : String(doc.createdAt ?? new Date().toISOString()),
      };
    });

    return {
      heroMovies: heroSource.map((m) => serializeMovie(m)),
      trendingMovies: trendingSource.map((m) => serializeMovie(m)),
      latestMovies: latestRaw.map((m) => serializeMovie(m)),
      topRatedMovies: topRatedRaw.map((m) => serializeMovie(m)),
      blogPosts,
    };
  } catch {
    return {
      heroMovies: [] as HeroMovie[],
      trendingMovies: [] as MovieSummary[],
      latestMovies: [] as MovieSummary[],
      topRatedMovies: [] as MovieSummary[],
      blogPosts: [] as BlogPostSummary[],
    };
  }
}

export default async function HomePage() {
  const {
    heroMovies,
    trendingMovies,
    latestMovies,
    topRatedMovies,
    blogPosts,
  } = await getHomePageData();

  return (
    <div>
      <HeroSection initialMovies={heroMovies} />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <TrendingMovies initialMovies={trendingMovies} />
        <LatestUploads initialMovies={latestMovies} />

        <div className="my-6">
          <AdUnit layout="in-article" format="fluid" />
        </div>

        <MovieCategories />
        <TopRated initialMovies={topRatedMovies} />
        <RecommendedSection />
        <PopularGenres />
        <BlogSection initialPosts={blogPosts} />

        <div className="my-6">
          <AdUnit format="rectangle" />
        </div>

        <NewsletterSection />
      </div>
    </div>
  );
}
