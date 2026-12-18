import { useState, useEffect } from "react";
import { useSearchParams, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, AlertTriangle, RefreshCw } from "lucide-react";
import api from "../../services/api";
import MovieCard from "../../components/movie/MovieCard";
import { MOVIE_CATEGORIES, POPULAR_GENRES } from "../../constants/categories";
import { useDocumentMeta } from "../../utils/seo";

const LANGUAGES = ["Hindi", "English", "Tamil", "Telugu", "Malayalam", "Kannada"];

export default function MoviesPage() {
  const { slug: routeCategory } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") || "";
  const category = routeCategory || searchParams.get("category") || "";
  const genre = searchParams.get("genre") || "";
  const language = searchParams.get("language") || "";
  const year = searchParams.get("year") || "";
  const trending = searchParams.get("trending") || "";
  const topRated = searchParams.get("topRated") || "";
  const featured = searchParams.get("featured") || "";
  const sort = searchParams.get("sort") || "newest";
  const page = Number(searchParams.get("page") || "1");

  const [searchInput, setSearchInput] = useState(q);
  const [prevQ, setPrevQ] = useState(q);

  if (prevQ !== q) {
    setPrevQ(q);
    setSearchInput(q);
  }

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === q) return;
    const timer = setTimeout(() => {
      const next = new URLSearchParams(searchParams);
      if (trimmed) next.set("q", trimmed);
      else next.delete("q");
      next.set("page", "1");
      setSearchParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, q, searchParams, setSearchParams]);

  useDocumentMeta({
    title: category
      ? `${category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} Movies — AtoZ Movies`
      : "Browse Movies & Series — AtoZ Movies",
    description: "Filter movies by industry, genre, language, release year, and rating.",
    canonicalPath: routeCategory ? `/categories/${routeCategory}` : "/movies",
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["movies", q, category, genre, language, year, trending, topRated, featured, sort, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (category) params.set("category", category);
      if (genre) params.set("genre", genre);
      if (language) params.set("language", language);
      if (year) params.set("year", year);
      if (trending) params.set("trending", trending);
      if (topRated) params.set("topRated", topRated);
      if (featured) params.set("featured", featured);
      if (sort) params.set("sort", sort);
      params.set("page", String(page));
      params.set("limit", "24");
      return (await api.get(`/movies?${params.toString()}`)).data;
    },
  });

  const updateFilter = (key, val) => {
    const next = new URLSearchParams(searchParams);
    if (val) next.set(key, val);
    else next.delete(key);
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    setSearchInput("");
    setSearchParams({});
  };

  const movies = data?.movies || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-slate-900 dark:text-white">
          Explore Movies &amp; Series
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {pagination.total} titles available
        </p>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
        <div className="relative lg:col-span-2">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search movies"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search title, actor, director..."
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md pl-9 pr-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-red-500"
          />
        </div>

        <select
          aria-label="Filter by industry"
          value={category}
          onChange={(e) => updateFilter("category", e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="">All Industries</option>
          {MOVIE_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by genre"
          value={genre}
          onChange={(e) => updateFilter("genre", e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="">All Genres</option>
          {POPULAR_GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by language"
          value={language}
          onChange={(e) => updateFilter("language", e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="">All Languages</option>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by release year"
          value={year}
          onChange={(e) => updateFilter("year", e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="">All Years</option>
          {Array.from({ length: 12 }, (_, i) => 2026 - i).map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort movies"
          value={sort}
          onChange={(e) => updateFilter("sort", e.target.value)}
          className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-800 dark:text-slate-100 outline-none"
        >
          <option value="newest">Newest First</option>
          <option value="popular">Most Popular</option>
          <option value="rating">Top Rated</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="aspect-[2/3] bg-slate-200 dark:bg-slate-800 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <AlertTriangle size={28} className="mx-auto text-red-500 mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Failed to load movies
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Please check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : movies.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <SlidersHorizontal size={28} className="mx-auto text-slate-400 mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            No matching movies found
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Try clearing some filters or searching with a different keyword.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="mt-4 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-md"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {movies.map((m) => (
              <MovieCard key={m._id} movie={m} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateFilter("page", String(page - 1))}
                className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-md disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600 dark:text-slate-400 px-3">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => updateFilter("page", String(page + 1))}
                className="px-4 py-2 text-sm font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-md disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
