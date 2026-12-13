import type { Metadata } from "next";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import {
  buildBreadcrumbJsonLd,
  buildMovieJsonLd,
  getSiteUrl,
} from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getSiteUrl();

  try {
    await connectDB();
    const movie = await Movie.findOne({ slug, status: "active" })
      .select("title description metaTitle metaDescription poster releaseYear genres")
      .lean();

    if (!movie) {
      return {
        title: "Movie Not Found",
        robots: { index: false, follow: false },
      };
    }

    const title = movie.metaTitle || `${movie.title} (${movie.releaseYear})`;
    const description =
      movie.metaDescription || movie.description?.slice(0, 160) || "";
    const canonical = `${siteUrl}/movies/${slug}`;

    return {
      title,
      description,
      alternates: { canonical },
      openGraph: {
        type: "video.movie",
        title,
        description,
        url: canonical,
        images: movie.poster ? [{ url: movie.poster, alt: movie.title }] : [],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: movie.poster ? [movie.poster] : [],
      },
    };
  } catch {
    return { title: "Movie Details" };
  }
}

export default async function MovieDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let movieLd: Record<string, unknown> | null = null;
  let breadcrumbLd: Record<string, unknown> | null = null;

  try {
    await connectDB();
    const movie = await Movie.findOne({ slug, status: "active" })
      .select(
        "title slug description poster releaseYear mediaType director genres rating reviewCount"
      )
      .lean();

    if (movie) {
      movieLd = buildMovieJsonLd(movie);
      breadcrumbLd = buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Movies", path: "/movies" },
        { name: movie.title, path: `/movies/${movie.slug}` },
      ]);
    }
  } catch {
    // Render children even if DB is unavailable
  }

  return (
    <>
      {movieLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(movieLd) }}
        />
      )}
      {breadcrumbLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      )}
      {children}
    </>
  );
}
