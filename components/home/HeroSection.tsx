"use client";
import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  FiPlay,
  FiStar,
  FiCalendar,
  FiClock,
  FiChevronLeft,
  FiChevronRight,
  FiInfo,
  FiSearch,
  FiFilm,
} from "react-icons/fi";
import type { MovieSummary } from "@/services/recommendation.service";

export interface HeroMovie extends MovieSummary {
  backdrop?: string;
  description?: string;
  duration?: number;
}

interface HeroSectionProps {
  initialMovies?: HeroMovie[];
}

const QUICK_CATEGORIES = [
  { label: "Bollywood", href: "/movies?category=bollywood" },
  { label: "Hollywood", href: "/movies?category=hollywood" },
  { label: "South Hindi", href: "/movies?category=south-hindi" },
  { label: "Web Series", href: "/movies?category=web-series" },
];

export default function HeroSection({ initialMovies }: HeroSectionProps) {
  const router = useRouter();
  const hasInitial = Array.isArray(initialMovies);
  const [movies, setMovies] = useState<HeroMovie[]>(initialMovies ?? []);
  const [loading, setLoading] = useState(!hasInitial);
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (hasInitial) return;
    let active = true;
    fetch("/api/movies?featured=true&limit=5")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.success && Array.isArray(d.movies) && d.movies.length > 0) {
          setMovies(d.movies);
        } else {
          setMovies([]);
        }
      })
      .catch(() => {
        if (active) setMovies([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasInitial]);

  const goNext = useCallback(() => {
    setCurrent((prev) => (movies.length > 0 ? (prev + 1) % movies.length : 0));
  }, [movies.length]);

  const goPrev = useCallback(() => {
    setCurrent((prev) =>
      movies.length > 0 ? (prev - 1 + movies.length) % movies.length : 0
    );
  }, [movies.length]);

  useEffect(() => {
    if (movies.length <= 1 || paused) return;
    const timer = setInterval(goNext, 7000);
    return () => clearInterval(timer);
  }, [movies.length, paused, goNext]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  if (loading) {
    return (
      <section className="relative w-full min-h-[540px] h-[76vh] max-h-[720px] bg-[#080808] flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-[#e50914] border-t-transparent rounded-full animate-spin" />
      </section>
    );
  }

  if (movies.length === 0) {
    return (
      <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#080808] via-[#12121a] to-[#1a0b0e] border-b border-white/10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 bg-[#e50914]/15 border border-[#e50914]/40 text-[#ff4d57] text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-sm mb-5">
              <FiFilm size={13} />
              AtoZ Movies Discovery
            </span>
            <h1 className="font-display font-bold text-4xl sm:text-5xl md:text-6xl uppercase tracking-wide text-white leading-tight mb-4">
              Discover Cinema, Trailers &amp; Reviews
            </h1>
            <p className="text-gray-300 text-sm sm:text-base leading-relaxed mb-8 max-w-xl">
              Explore curated Bollywood, Hollywood, South Hindi Dubbed movies and web series with official trailers, ratings, and verified streaming availability.
            </p>
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3 mb-6 max-w-xl">
              <div className="relative flex-1">
                <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search movies, actors, directors, genres..."
                  aria-label="Search movies"
                  className="w-full bg-white/10 border border-white/15 focus:border-[#e50914] rounded-sm pl-10 pr-4 py-3 text-sm text-white placeholder-gray-400 outline-none"
                />
              </div>
              <button
                type="submit"
                className="btn-red text-white font-bold px-6 py-3 rounded-sm uppercase tracking-wider text-sm shrink-0"
              >
                Search
              </button>
            </form>
            <div className="flex flex-wrap items-center gap-2">
              {QUICK_CATEGORIES.map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  className="text-xs font-semibold text-gray-300 hover:text-white bg-white/5 hover:bg-white/15 border border-white/10 px-3 py-1.5 rounded-sm transition-colors"
                >
                  {cat.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  const movie = movies[current] ?? movies[0];
  const heroBg = movie.backdrop || movie.poster;

  return (
    <section
      aria-label="Featured Movies"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full min-h-[560px] h-[78vh] max-h-[740px] overflow-hidden bg-[#080808]"
    >
      {/* Backdrop */}
      <div className="absolute inset-0 transition-opacity duration-500" key={movie._id}>
        {heroBg && (
          <Image
            src={heroBg}
            alt={movie.title}
            fill
            className="object-cover object-center"
            priority
            sizes="100vw"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080808] via-[#080808]/75 to-[#080808]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080808] via-transparent to-[#080808]/40" />
      </div>

      {/* Main Content */}
      <div className="relative h-full max-w-[1400px] mx-auto px-4 sm:px-8 md:px-14 flex items-center">
        <div className="max-w-2xl w-full pt-4 pb-12">
          {/* Badges */}
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className="bg-[#e50914] text-white text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-sm">
              {movie.category?.replace(/-/g, " ") || "Featured"}
            </span>
            {movie.quality?.[0] && (
              <span className="bg-black/60 border border-white/20 text-gray-200 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm">
                {movie.quality[0]}
              </span>
            )}
            {movie.language && (
              <span className="bg-white/10 text-gray-200 text-[11px] font-semibold px-2.5 py-1 rounded-sm">
                {movie.language}
              </span>
            )}
          </div>

          {/* Title */}
          <h1 className="font-display font-bold text-3xl sm:text-5xl md:text-6xl uppercase tracking-wide text-white leading-[1.05] mb-3 drop-shadow-sm">
            {movie.title}
          </h1>

          {/* Metadata Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mb-4 text-xs sm:text-sm text-gray-300">
            <div className="flex items-center gap-1.5 text-[#fbbf24]">
              <FiStar size={14} fill="currentColor" />
              <span className="text-white font-bold">
                {typeof movie.rating === "number" ? movie.rating.toFixed(1) : "N/A"}
              </span>
              <span className="text-gray-400 text-xs">/10</span>
            </div>
            {movie.releaseYear && (
              <>
                <span className="text-white/25">•</span>
                <div className="flex items-center gap-1.5">
                  <FiCalendar size={13} className="text-gray-400" />
                  <span>{movie.releaseYear}</span>
                </div>
              </>
            )}
            {movie.duration && (
              <>
                <span className="text-white/25">•</span>
                <div className="flex items-center gap-1.5">
                  <FiClock size={13} className="text-gray-400" />
                  <span>{movie.duration} min</span>
                </div>
              </>
            )}
            {movie.genres && movie.genres.length > 0 && (
              <>
                <span className="text-white/25">•</span>
                <div className="flex items-center gap-2">
                  {movie.genres.slice(0, 3).map((g: string) => (
                    <span key={g} className="text-gray-300">
                      {g}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Synopsis */}
          {movie.description && (
            <p className="text-gray-300 text-sm leading-relaxed mb-6 max-w-xl line-clamp-3">
              {movie.description}
            </p>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 flex-wrap mb-6">
            <Link
              href={`/movies/${movie.slug}`}
              className="btn-red flex items-center gap-2 text-white font-bold px-6 py-3 rounded-sm uppercase tracking-wider text-xs sm:text-sm"
            >
              <FiPlay size={15} fill="currentColor" />
              Watch Trailer
            </Link>
            <Link
              href={`/movies/${movie.slug}`}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 text-white font-bold px-6 py-3 rounded-sm uppercase tracking-wider text-xs sm:text-sm transition-colors"
            >
              <FiInfo size={15} />
              More Info
            </Link>
          </div>

          {/* Inline Discovery Search */}
          <form onSubmit={handleSearch} className="hidden sm:flex items-center gap-2 max-w-md">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Quick search movies, cast, or genres..."
                aria-label="Quick search movies"
                className="w-full bg-black/55 backdrop-blur-sm border border-white/15 focus:border-[#e50914] rounded-sm pl-9 pr-3 py-2 text-xs text-white placeholder-gray-400 outline-none"
              />
            </div>
            <button
              type="submit"
              className="bg-white/15 hover:bg-[#e50914] text-white text-xs font-semibold px-4 py-2 rounded-sm transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        {/* Desktop Poster Preview Card + Thumbnail Switcher */}
        <div className="hidden xl:flex flex-col items-end gap-3 ml-auto">
          <Link
            href={`/movies/${movie.slug}`}
            className="relative w-52 h-76 rounded-sm overflow-hidden shadow-2xl border border-white/15 group"
          >
            {movie.poster && (
              <Image
                src={movie.poster}
                alt={movie.title}
                fill
                sizes="208px"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3 right-3 text-white text-xs font-semibold truncate">
              {movie.title}
            </div>
          </Link>

          {movies.length > 1 && (
            <div className="flex items-center gap-2">
              {movies.map((m, i) => (
                <button
                  key={m._id}
                  type="button"
                  onClick={() => setCurrent(i)}
                  aria-label={`Show ${m.title}`}
                  className={`relative w-10 h-14 rounded-sm overflow-hidden border transition-all ${
                    i === current
                      ? "border-[#e50914] scale-105 ring-1 ring-[#e50914]"
                      : "border-white/20 opacity-60 hover:opacity-100"
                  }`}
                >
                  {m.poster ? (
                    <Image src={m.poster} alt={m.title} fill sizes="40px" className="object-cover" />
                  ) : (
                    <span className="block w-full h-full bg-[#1a1a1a]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Navigation Arrows */}
      {movies.length > 1 && (
        <>
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous featured movie"
            className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-[#e50914] border border-white/15 text-white items-center justify-center transition-colors rounded-sm"
          >
            <FiChevronLeft size={20} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="Next featured movie"
            className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-[#e50914] border border-white/15 text-white items-center justify-center transition-colors rounded-sm"
          >
            <FiChevronRight size={20} />
          </button>
        </>
      )}

      {/* Dot Indicators */}
      {movies.length > 1 && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2">
          {movies.map((m, i) => (
            <button
              key={m._id}
              type="button"
              onClick={() => setCurrent(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`transition-all rounded-full ${
                i === current
                  ? "w-8 h-2 bg-[#e50914]"
                  : "w-2 h-2 bg-white/35 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
