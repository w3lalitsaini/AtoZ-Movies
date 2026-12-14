"use client";
import { useEffect, useState, useRef } from "react";
import MovieCard, { MovieCardSkeleton } from "@/components/movies/MovieCard";
import SectionHeader from "@/components/ui/SectionHeader";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import type { MovieSummary } from "@/services/recommendation.service";

interface TopRatedProps {
  initialMovies?: MovieSummary[];
}

export default function TopRated({ initialMovies }: TopRatedProps) {
  const hasInitial = Array.isArray(initialMovies);
  const [movies, setMovies] = useState<MovieSummary[]>(initialMovies ?? []);
  const [loading, setLoading] = useState(!hasInitial);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (hasInitial) return;
    fetch("/api/movies?topRated=true&limit=8")
      .then((r) => r.json())
      .then((d) => setMovies(d.success ? d.movies : []))
      .catch(() => setMovies([]))
      .finally(() => setLoading(false));
  }, [hasInitial]);

  if (!loading && movies.length === 0) return null;

  const scroll = (dir: "left" | "right") => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === "left" ? -300 : 300, behavior: "smooth" });
  };

  return (
    <section className="py-10 border-t border-gray-200 dark:border-[#1a1a1a] bg-white dark:bg-transparent">
      <SectionHeader title="Top Rated" subtitle="Highest rated of all time" viewAllHref="/movies?topRated=true" />
      <div className="relative">
        <button
          onClick={() => scroll("left")}
          className="absolute -left-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 bg-white dark:bg-[#111] hover:bg-[#e50914] dark:hover:bg-[#e50914] border border-gray-200 dark:border-[#222] text-[#111] dark:text-white hover:text-white flex items-center justify-center rounded-full transition-all shadow-lg"
        >
          <FiChevronLeft size={16} />
        </button>
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto scrollbar-hide pb-2"
          style={{ scrollbarWidth: "none" }}
        >
          {loading
            ? Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="shrink-0 w-40">
                  <MovieCardSkeleton />
                </div>
              ))
            : movies.map((m) => (
                <div key={m._id} className="shrink-0 w-40">
                  <MovieCard movie={m} size="sm" />
                </div>
              ))
          }
        </div>
        <button
          onClick={() => scroll("right")}
          className="absolute -right-4 top-1/2 -translate-y-1/2 z-10 w-9 h-9 bg-white dark:bg-[#111] hover:bg-[#e50914] dark:hover:bg-[#e50914] border border-gray-200 dark:border-[#222] text-[#111] dark:text-white hover:text-white flex items-center justify-center rounded-full transition-all shadow-lg"
        >
          <FiChevronRight size={16} />
        </button>
      </div>
    </section>
  );
}
