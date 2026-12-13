export function getSiteUrl(): string {
  const configured =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXTAUTH_URL;

  if (configured && configured.trim()) {
    return configured.replace(/\/+$/, "");
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return process.env.NODE_ENV === "production"
    ? "https://atozmovies.in"
    : "http://localhost:3000";
}

export function buildWebsiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "AtoZ Movies",
    url: siteUrl,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/search?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

export function buildMovieJsonLd(movie: {
  title: string;
  slug: string;
  description: string;
  poster: string;
  releaseYear: number;
  mediaType?: string;
  director?: string;
  genres?: string[];
  rating?: number;
  reviewCount?: number;
}) {
  const siteUrl = getSiteUrl();
  const schemaType = movie.mediaType === "series" ? "TVSeries" : "Movie";
  const base: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": schemaType,
    name: movie.title,
    description: movie.description?.slice(0, 300),
    image: movie.poster,
    url: `${siteUrl}/movies/${movie.slug}`,
    datePublished: String(movie.releaseYear),
    genre: movie.genres || [],
  };

  if (movie.director) {
    base.director = { "@type": "Person", name: movie.director };
  }

  // Only include AggregateRating when real user reviews exist
  if (movie.reviewCount && movie.reviewCount > 0 && movie.rating) {
    base.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: movie.rating,
      bestRating: 10,
      worstRating: 1,
      ratingCount: movie.reviewCount,
    };
  }

  return base;
}

export function buildArticleJsonLd(post: {
  title: string;
  slug: string;
  excerpt: string;
  featuredImage?: string;
  authorName?: string;
  createdAt: Date | string;
  updatedAt?: Date | string;
}) {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.excerpt,
    image: post.featuredImage || undefined,
    url: `${siteUrl}/blog/${post.slug}`,
    datePublished: new Date(post.createdAt).toISOString(),
    dateModified: new Date(post.updatedAt || post.createdAt).toISOString(),
    author: {
      "@type": "Person",
      name: post.authorName || "AtoZ Movies Editorial",
    },
    publisher: {
      "@type": "Organization",
      name: "AtoZ Movies",
      url: siteUrl,
    },
  };
}
