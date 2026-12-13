"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import SectionHeader from "@/components/ui/SectionHeader";
import MovieCard from "@/components/movies/MovieCard";
import type { MovieSummary } from "@/services/recommendation.service";

export default function RecommendedSection() {
  const { data: session } = useSession();
  const [movies, setMovies] = useState<MovieSummary[]>([]);
  const [heading, setHeading] = useState("Recommended For You");
  const [subtitle, setSubtitle] = useState("Curated picks based on your activity");
  const [sectionKey, setSectionKey] = useState<string>("recommended_for_you");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recommendations?limit=6")
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) return;
        if (d.type === "personalized" && d.sections) {
          const list = d.sections.recommendedForYou?.length
            ? d.sections.recommendedForYou
            : d.sections.fallbackTrending || [];
          setMovies(list);
          setHeading(
            d.sections.becauseYouLiked?.anchorTitle
              ? `Recommended • Similar to ${d.sections.becauseYouLiked.anchorTitle}`
              : "Recommended For You"
          );
          setSubtitle("Personalized picks from your watchlist, favorites & history");
          setSectionKey("recommended_for_you");
        } else if (Array.isArray(d.movies)) {
          setMovies(d.movies);
          setHeading("Discover Popular Picks");
          setSubtitle("Trending titles you might enjoy");
          setSectionKey("trending_fallback");
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session?.user?.id]);

  const trackClick = (movieId: string) => {
    fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        movieId,
        section: sectionKey,
        eventType: "click",
      }),
    }).catch(() => {});
  };

  if (loading || movies.length === 0) return null;

  return (
    <section className="py-10 border-t border-gray-200 dark:border-[#1a1a1a]">
      <SectionHeader title={heading} subtitle={subtitle} viewAllHref="/movies" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {movies.map((movie) => (
          <div key={movie._id} onClick={() => trackClick(movie._id)}>
            <MovieCard movie={movie} />
          </div>
        ))}
      </div>
    </section>
  );
}
