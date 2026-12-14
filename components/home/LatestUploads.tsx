"use client";
import { useEffect, useState } from "react";
import MovieCard, { MovieCardSkeleton } from "@/components/movies/MovieCard";
import SectionHeader from "@/components/ui/SectionHeader";
import type { MovieSummary } from "@/services/recommendation.service";

interface LatestUploadsProps {
  initialMovies?: MovieSummary[];
}

export default function LatestUploads({ initialMovies }: LatestUploadsProps) {
  const hasInitial = Array.isArray(initialMovies);
  const [movies, setMovies] = useState<MovieSummary[]>(initialMovies ?? []);
  const [loading, setLoading] = useState(!hasInitial);

  useEffect(() => {
    if (hasInitial) return;
    fetch("/api/movies?limit=6&sort=-createdAt")
      .then((r) => r.json())
      .then((d) => setMovies(d.success ? d.movies : []))
      .catch(() => setMovies([]))
      .finally(() => setLoading(false));
  }, [hasInitial]);

  if (!loading && movies.length === 0) return null;

  return (
    <section className="py-10 border-t border-gray-200 dark:border-[#1a1a1a] bg-white dark:bg-transparent">
      <SectionHeader title="Latest Uploads" subtitle="Freshly added movies & series" viewAllHref="/movies" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <MovieCardSkeleton key={i} />)
          : movies.map((m) => <MovieCard key={m._id} movie={m} />)
        }
      </div>
    </section>
  );
}
