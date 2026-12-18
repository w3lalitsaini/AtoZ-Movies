import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Star,
  Calendar,
  Clock,
  Heart,
  Bookmark,
  ExternalLink,
  Play,
  Trash2,
  ThumbsUp,
  Download,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import MovieCard from "../../components/movie/MovieCard";
import { useDocumentMeta } from "../../utils/seo";

export default function MovieDetailPage() {
  const { slug } = useParams();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(8);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewContent, setReviewContent] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["movie", slug],
    queryFn: async () => (await api.get(`/movies/${slug}`)).data,
  });

  const movie = data?.movie;
  const related = data?.related || [];

  useEffect(() => {
    if (user && movie?._id) {
      api.post(`/users/history/${movie._id}`).catch(() => null);
    }
  }, [user, movie?._id]);

  useDocumentMeta({
    title: movie
      ? movie.metaTitle || `${movie.title} (${movie.releaseYear}) — AtoZ Movies`
      : "Movie Details — AtoZ Movies",
    description: movie?.metaDescription || movie?.description?.slice(0, 155),
    canonicalPath: `/movies/${slug}`,
    ogImage: movie?.backdrop || movie?.poster,
    ogType: "video.movie",
    jsonLd: movie
      ? {
          "@context": "https://schema.org",
          "@type": "Movie",
          name: movie.title,
          description: movie.description,
          image: movie.poster,
          datePublished: movie.releaseYear ? String(movie.releaseYear) : undefined,
          genre: movie.genres,
          director: movie.director
            ? { "@type": "Person", name: movie.director }
            : undefined,
        }
      : null,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ["movie-reviews", movie?._id],
    enabled: Boolean(movie?._id),
    queryFn: async () => (await api.get(`/comments/movie/${movie._id}`)).data,
  });

  const handleToggle = async (type) => {
    if (!user) {
      toast.error("Please sign in to save movies");
      return;
    }
    try {
      const { data: res } = await api.post(`/users/${type}/${movie._id}`);
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      toast.success(
        res.saved ? `Added to ${type}` : `Removed from ${type}`
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, `Failed to update ${type}`));
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to submit a review");
      return;
    }
    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 10) {
      toast.error("Rating must be between 1 and 10");
      return;
    }
    setSubmitting(true);
    try {
      const { data: res } = await api.post("/comments/movie", {
        movieId: movie._id,
        rating: numericRating,
        title: reviewTitle.trim(),
        content: reviewContent.trim(),
      });
      toast.success(res.message || "Review submitted!");
      setReviewTitle("");
      setReviewContent("");
      queryClient.invalidateQueries({ queryKey: ["movie-reviews", movie._id] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to submit review"));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (id) => {
    try {
      await api.delete(`/comments/movie/${id}`);
      toast.success("Review deleted");
      queryClient.invalidateQueries({ queryKey: ["movie-reviews", movie._id] });
    } catch {
      toast.error("Failed to delete review");
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Movie Not Found</h1>
        <Link to="/movies" className="mt-4 inline-block text-red-600 font-semibold">
          ← Browse All Movies
        </Link>
      </div>
    );
  }

  const activeStreamingLinks = (movie.streamingLinks || []).filter((s) => s.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      {/* Main Info Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-4 lg:col-span-3">
          <div className="aspect-[2/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
            <img
              src={movie.poster}
              alt={movie.title}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-red-600 text-white text-xs font-bold uppercase px-2.5 py-1 rounded">
              {movie.category?.replace(/-/g, " ")}
            </span>
            {movie.language && (
              <span className="bg-slate-100 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded">
                {movie.language}
              </span>
            )}
            {(movie.quality || []).map((q) => (
              <span
                key={q}
                className="bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold px-2.5 py-1 rounded"
              >
                {q}
              </span>
            ))}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-slate-900">
            {movie.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1 font-bold text-slate-900">
              <Star size={16} className="text-amber-500 fill-amber-500" />
              {(movie.rating || movie.imdbRating || 0).toFixed(1)}/10
            </span>
            <span className="inline-flex items-center gap-1">
              <Calendar size={14} /> {movie.releaseYear}
            </span>
            {movie.duration > 0 && (
              <span className="inline-flex items-center gap-1">
                <Clock size={14} /> {movie.duration} min
              </span>
            )}
            {movie.director && <span>Director: {movie.director}</span>}
          </div>

          <div className="flex flex-wrap gap-2">
            {(movie.genres || []).map((g) => (
              <Link
                key={g}
                to={`/movies?genre=${encodeURIComponent(g)}`}
                className="text-xs font-medium bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-700 px-3 py-1 rounded-full"
              >
                {g}
              </Link>
            ))}
          </div>

          <p className="text-slate-700 text-sm sm:text-base leading-relaxed whitespace-pre-line">
            {movie.description}
          </p>

          {/* Technical & Release Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Director</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5 truncate">
                {movie.director || "TBA"}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Language</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {movie.language || "Hindi"}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Runtime</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {movie.duration ? `${movie.duration} min` : "TBA"}
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Release Year</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5">
                {movie.releaseYear}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {movie.trailerUrl && (
              <a
                href={movie.trailerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-sm font-semibold"
              >
                <Play size={15} /> Official Trailer
              </a>
            )}
            <button
              type="button"
              onClick={() => handleToggle("watchlist")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200"
            >
              <Bookmark size={15} /> Watchlist
            </button>
            <button
              type="button"
              onClick={() => handleToggle("favorites")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200"
            >
              <Heart size={15} /> Favorite
            </button>
          </div>

          {/* Authorized Streaming Links */}
          {activeStreamingLinks.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Where to Watch (Authorized Platforms)
              </h2>
              <div className="flex flex-wrap gap-2">
                {activeStreamingLinks.map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                  >
                    {link.provider} ({link.availabilityType})
                    <ExternalLink size={12} />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Available Resolutions & Verified Links (4K / 1080p / 720p / 480p) */}
          <div className="pt-4 border-t border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Available Formats &amp; Quality Options
            </h2>
            {Array.isArray(movie.downloadLinks) && movie.downloadLinks.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {movie.downloadLinks.map((dl, idx) => (
                  <a
                    key={idx}
                    href={dl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-slate-900 hover:bg-red-600 text-white text-xs font-semibold transition-colors"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Download size={14} />
                      {dl.quality}
                    </span>
                    {dl.size && <span className="text-white/80">{dl.size}</span>}
                  </a>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { q: "4K", label: "2160p Ultra HD" },
                  { q: "1080p", label: "Full HD" },
                  { q: "720p", label: "Standard HD" },
                  { q: "480p", label: "Mobile SD" },
                ]
                  .filter(
                    (f) =>
                      !movie.quality?.length ||
                      movie.quality.some((mq) =>
                        mq.toLowerCase().includes(f.q.toLowerCase())
                      )
                  )
                  .map((f) => (
                    <div
                      key={f.q}
                      className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
                    >
                      <span className="text-xs font-bold text-slate-900">{f.q}</span>
                      <span className="text-[11px] text-slate-500">{f.label}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Cast */}
      {(movie.cast?.length || 0) > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="font-display text-xl font-bold uppercase text-slate-900 mb-4">
            Cast
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {movie.cast.map((c, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <p className="font-semibold text-sm text-slate-900">{c.name}</p>
                {c.character && (
                  <p className="text-xs text-slate-500 mt-0.5">{c.character}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Reviews */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
        <h2 className="font-display text-xl font-bold uppercase text-slate-900">
          Community Reviews ({reviewsData?.reviews?.length || 0})
        </h2>

        <form onSubmit={handleSubmitReview} className="space-y-3 bg-slate-50 p-4 rounded-lg border border-slate-200">
          <div className="flex flex-wrap items-center gap-4">
            <label className="text-xs font-semibold text-slate-700">
              Rating (1-10):
              <input
                type="number"
                min={1}
                max={10}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="ml-2 w-16 bg-white border border-slate-200 rounded px-2 py-1 text-sm"
              />
            </label>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review headline (optional)"
              className="flex-1 min-w-[200px] bg-white border border-slate-200 rounded px-3 py-1.5 text-sm outline-none"
            />
          </div>
          <textarea
            rows={3}
            required
            value={reviewContent}
            onChange={(e) => setReviewContent(e.target.value)}
            placeholder={
              user ? "Share your honest review..." : "Sign in to write a review..."
            }
            className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-sm outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary px-5 py-2 rounded-md text-xs font-semibold uppercase tracking-wider disabled:opacity-50"
          >
            {submitting ? "Submitting..." : "Submit Review"}
          </button>
        </form>

        <div className="space-y-3">
          {(reviewsData?.reviews || []).map((rev) => (
            <div key={rev._id} className="p-4 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-slate-900">
                    {rev.user?.name || "Member"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded">
                    <Star size={11} className="fill-amber-500" /> {rev.rating}/10
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) return toast.error("Sign in to like reviews");
                      await api.post(`/comments/movie/${rev._id}/like`);
                      queryClient.invalidateQueries({ queryKey: ["movie-reviews", movie._id] });
                    }}
                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600"
                  >
                    <ThumbsUp size={13} /> {rev.likes || 0}
                  </button>
                  {user && rev.user?._id === user.id && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev._id)}
                      className="text-slate-400 hover:text-red-600"
                      aria-label="Delete review"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
              {rev.title && (
                <p className="font-semibold text-sm text-slate-800 mt-1">{rev.title}</p>
              )}
              <p className="text-sm text-slate-600 mt-1">{rev.content}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-bold uppercase text-slate-900 mb-4">
            Related Movies
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {related.map((m) => (
              <MovieCard key={m._id} movie={m} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
