"use client";
import { useEffect, useState } from "react";
import MovieCard, { MovieCardSkeleton } from "@/components/movies/MovieCard";
import SectionHeader from "@/components/ui/SectionHeader";
import type { MovieSummary } from "@/services/recommendation.service";

interface TrendingMoviesProps {
  initialMovies?: MovieSummary[];
}

export default function TrendingMovies({ initialMovies }: TrendingMoviesProps) {
  const hasInitial = Array.isArray(initialMovies);
  const [movies, setMovies] = useState<MovieSummary[]>(initialMovies ?? []);
  const [loading, setLoading] = useState(!hasInitial);

  useEffect(() => {
    if (hasInitial) return;
    fetch("/api/movies?trending=true&limit=8")
      .then((r) => r.json())
      .then((d) => {
        setMovies(d.success ? d.movies : []);
      })
      .catch(() => setMovies([]))
      .finally(() => setLoading(false));
  }, [hasInitial]);

  if (!loading && movies.length === 0) return null;

  return (
    <section className="py-10 bg-white dark:bg-transparent">
      <SectionHeader title="Trending Movies" subtitle="Most watched this week" viewAllHref="/movies?trending=true" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-8 gap-3">
        {loading
          ? Array.from({ length: 8 }, (_, i) => <MovieCardSkeleton key={i} />)
          : movies.map((m) => <MovieCard key={m._id} movie={m} size="sm" />)
        }
      </div>
    </section>
  );
}
