import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Play,
  Star,
  Calendar,
  Clock,
  ChevronLeft,
  ChevronRight,
  Info,
  ArrowRight,
  Mail,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import MovieCard from "../../components/movie/MovieCard";
import { MOVIE_CATEGORIES, POPULAR_GENRES } from "../../constants/categories";
import { useDocumentMeta } from "../../utils/seo";

function SectionTitle({ title, subtitle, to }) {
  return (
    <div className="flex items-end justify-between mb-4 sm:mb-5">
      <div>
        <h2 className="font-display text-xl sm:text-3xl font-bold uppercase tracking-wide text-slate-900 dark:text-white">
          {title}
        </h2>
        {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
      </div>
      {to && (
        <Link
          to={to}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-red-600 hover:text-red-500 shrink-0"
        >
          View All <ArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const [heroIdx, setHeroIdx] = useState(0);
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  const { data: featuredData } = useQuery({
    queryKey: ["home-featured"],
    queryFn: async () => (await api.get("/movies?featured=true&limit=5")).data,
  });

  const { data: trendingData, isLoading: loadingTrending } = useQuery({
    queryKey: ["home-trending"],
    queryFn: async () => (await api.get("/movies?trending=true&limit=8")).data,
  });

  const { data: latestData, isLoading: loadingLatest } = useQuery({
    queryKey: ["home-latest"],
    queryFn: async () => (await api.get("/movies?sort=newest&limit=6")).data,
  });

  const { data: bollywoodData } = useQuery({
    queryKey: ["home-bollywood"],
    queryFn: async () =>
      (await api.get("/movies?category=bollywood&limit=6")).data,
  });

  const { data: hollywoodData } = useQuery({
    queryKey: ["home-hollywood"],
    queryFn: async () =>
      (await api.get("/movies?category=hollywood&limit=6")).data,
  });

  const { data: southData } = useQuery({
    queryKey: ["home-south"],
    queryFn: async () =>
      (await api.get("/movies?category=south-hindi&limit=6")).data,
  });

  const { data: topRatedData } = useQuery({
    queryKey: ["home-top-rated"],
    queryFn: async () => (await api.get("/movies?sort=rating&limit=6")).data,
  });

  const { data: blogData } = useQuery({
    queryKey: ["home-blogs"],
    queryFn: async () => (await api.get("/blogs?limit=3")).data,
  });

  const featuredMovies = (
    featuredData?.movies?.length
      ? featuredData.movies
      : latestData?.movies || []
  ).filter((m) => m.category !== "web-series");

  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIdx((i) => (i + 1) % featuredMovies.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [featuredMovies.length]);

  const activeHero = featuredMovies[heroIdx] || featuredMovies[0];

  useDocumentMeta({
    title: "AtoZ Movies — Discover Movies, Trailers & Reviews",
    description:
      "Discover Bollywood, Hollywood, South Hindi Dubbed movies and web series with official trailers, ratings, and verified streaming availability.",
    canonicalPath: "/",
    ogImage: activeHero?.backdrop || activeHero?.poster,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "AtoZ Movies",
      url: import.meta.env.VITE_SITE_URL || window.location.origin,
    },
  });

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const { data } = await api.post("/newsletter/subscribe", {
        email: newsletterEmail.trim(),
      });
      toast.success(data.message || "Subscribed!");
      setNewsletterEmail("");
    } catch (err) {
      toast.error(err.response?.data?.error || "Subscription failed");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-slate-950">
      {/* Hero Section — Backend Movies Only, No Search Bar */}
      {activeHero && (
        <section className="relative bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-3 sm:space-y-4 order-2 lg:order-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-red-600 text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded">
                  {activeHero.category?.replace(/-/g, " ") || "Featured"}
                </span>
                {activeHero.quality?.[0] && (
                  <span className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-semibold px-2.5 py-1 rounded">
                    {activeHero.quality[0]}
                  </span>
                )}
                {activeHero.language && (
                  <span className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-medium px-2.5 py-1 rounded">
                    {activeHero.language}
                  </span>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-bold uppercase tracking-tight text-slate-900 dark:text-white leading-none">
                {activeHero.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                  <Star size={15} className="text-amber-500 fill-amber-500" />
                  {(activeHero.rating || activeHero.imdbRating || 0).toFixed(1)}/10
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar size={14} /> {activeHero.releaseYear}
                </span>
                {activeHero.duration > 0 && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={14} /> {activeHero.duration} min
                    </span>
                  </>
                )}
              </div>

              {activeHero.description && (
                <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed line-clamp-3 max-w-2xl">
                  {activeHero.description}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/movies/${activeHero.slug}`}
                  className="btn-primary inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-md text-xs sm:text-sm font-semibold shadow-xs"
                >
                  <Play size={16} /> Watch Trailer
                </Link>
                <Link
                  to={`/movies/${activeHero.slug}`}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-md text-xs sm:text-sm font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  <Info size={16} /> Movie Details
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2">
              <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-md">
                {(activeHero.backdrop || activeHero.poster) && (
                  <img
                    src={activeHero.backdrop || activeHero.poster}
                    alt={activeHero.title}
                    className="w-full h-full object-cover"
                  />
                )}
                {featuredMovies.length > 1 && (
                  <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIdx(
                          (i) =>
                            (i - 1 + featuredMovies.length) %
                            featuredMovies.length
                        )
                      }
                      aria-label="Previous movie"
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIdx((i) => (i + 1) % featuredMovies.length)
                      }
                      aria-label="Next movie"
                      className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-14 py-10">
        {/* Trending */}
        {(loadingTrending || (trendingData?.movies?.length || 0) > 0) && (
          <section>
            <SectionTitle
              title="Trending Now"
              subtitle="Most viewed movies this week"
              to="/movies?trending=true"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {loadingTrending
                ? Array.from({ length: 6 }, (_, i) => (
                    <div
                      key={i}
                      className="aspect-[2/3] rounded-lg bg-slate-200 animate-pulse"
                    />
                  ))
                : trendingData.movies.slice(0, 6).map((m) => (
                    <MovieCard key={m._id} movie={m} />
                  ))}
            </div>
          </section>
        )}

        {/* Latest Uploads */}
        {(loadingLatest || (latestData?.movies?.length || 0) > 0) && (
          <section>
            <SectionTitle
              title="Latest Uploads"
              subtitle="Freshly added movies & series"
              to="/movies?sort=newest"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {loadingLatest
                ? Array.from({ length: 6 }, (_, i) => (
                    <div
                      key={i}
                      className="aspect-[2/3] rounded-lg bg-slate-200 animate-pulse"
                    />
                  ))
                : latestData.movies.map((m) => (
                    <MovieCard key={m._id} movie={m} />
                  ))}
            </div>
          </section>
        )}

        {/* Category Strip */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
          <SectionTitle title="Browse by Industry" subtitle="Explore curated collections" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {MOVIE_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                to={`/movies?category=${cat.slug}`}
                className="p-3.5 sm:p-4 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 hover:border-red-300 text-center transition-colors"
              >
                <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-slate-100">{cat.label}</span>
              </Link>
            ))}
          </div>
        </section>

        {/* Bollywood */}
        {(bollywoodData?.movies?.length || 0) > 0 && (
          <section>
            <SectionTitle
              title="Bollywood Movies"
              to="/movies?category=bollywood"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {bollywoodData.movies.map((m) => (
                <MovieCard key={m._id} movie={m} />
              ))}
            </div>
          </section>
        )}

        {/* Hollywood */}
        {(hollywoodData?.movies?.length || 0) > 0 && (
          <section>
            <SectionTitle
              title="Hollywood Movies"
              to="/movies?category=hollywood"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {hollywoodData.movies.map((m) => (
                <MovieCard key={m._id} movie={m} />
              ))}
            </div>
          </section>
        )}

        {/* South Indian Hindi Dubbed */}
        {(southData?.movies?.length || 0) > 0 && (
          <section>
            <SectionTitle
              title="South Hindi Dubbed"
              to="/movies?category=south-hindi"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {southData.movies.map((m) => (
                <MovieCard key={m._id} movie={m} />
              ))}
            </div>
          </section>
        )}

        {/* Top Rated */}
        {(topRatedData?.movies?.length || 0) > 0 && (
          <section>
            <SectionTitle
              title="Top Rated"
              subtitle="Highest rated by our community"
              to="/movies?sort=rating"
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {topRatedData.movies.map((m) => (
                <MovieCard key={m._id} movie={m} />
              ))}
            </div>
          </section>
        )}

        {/* Genres */}
        <section>
          <SectionTitle title="Popular Genres" />
          <div className="flex flex-wrap gap-2">
            {POPULAR_GENRES.map((genre) => (
              <Link
                key={genre}
                to={`/movies?genre=${encodeURIComponent(genre)}`}
                className="px-4 py-2 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-red-400 hover:text-red-600 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors"
              >
                {genre}
              </Link>
            ))}
          </div>
        </section>

        {/* Latest Blog Articles */}
        {(blogData?.posts?.length || 0) > 0 && (
          <section>
            <SectionTitle
              title="Editorial & Movie News"
              subtitle="Reviews, box office & top lists"
              to="/blog"
            />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {blogData.posts.map((post) => (
                <Link
                  key={post._id}
                  to={`/blog/${post.slug}`}
                  className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-red-300 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all"
                >
                  <div className="h-44 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {post.featuredImage && (
                      <img
                        src={post.featuredImage}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <span className="text-[11px] font-bold uppercase text-red-600">
                      {post.category}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-red-600 mt-1 line-clamp-2">
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Newsletter */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 text-center">
          <div className="max-w-lg mx-auto space-y-3">
            <div className="w-10 h-10 rounded-full bg-red-50 dark:bg-red-950/40 text-red-600 flex items-center justify-center mx-auto">
              <Mail size={18} />
            </div>
            <h2 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Weekly Movie Digest
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Get new releases, top-rated picks, and editorial reviews delivered to your inbox.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row gap-2 pt-2"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-red-500 rounded-md px-4 py-2.5 text-sm text-slate-900 dark:text-white outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="btn-primary px-6 py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
              >
                {subscribing ? "Subscribing..." : "Subscribe"}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
