import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Sparkles, Edit3 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { MOVIE_CATEGORIES } from "../../constants/categories";

const EMPTY_MOVIE_FORM = {
  title: "",
  description: "",
  poster: "",
  backdrop: "",
  trailerUrl: "",
  releaseYear: new Date().getFullYear(),
  duration: 140,
  rating: 7.5,
  category: "bollywood",
  language: "Hindi",
  director: "",
  genres: "",
  quality: "4K, 1080p, 720p, 480p",
  isFeatured: false,
  isTrending: false,
  isTopRated: false,
  status: "active",
  downloadLinksText: "",
};

function parseDownloadLinks(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [quality, size, url] = line.split("|").map((s) => s.trim());
      return { quality, size: size || "", url };
    })
    .filter((d) => d.quality && d.url);
}

export default function AdminMoviesTab() {
  const queryClient = useQueryClient();
  const [editingMovieId, setEditingMovieId] = useState(null);
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE_FORM);

  const { data: moviesData } = useQuery({
    queryKey: ["admin-movies"],
    queryFn: async () => (await api.get("/admin/movies")).data,
  });

  const handleGeminiGenerate = async () => {
    if (!movieForm.title.trim()) {
      return toast.error("Enter a movie title first");
    }
    try {
      const { data } = await api.post("/admin/movies/generate", {
        title: movieForm.title.trim(),
      });
      const d = data.data;
      setMovieForm((p) => ({
        ...p,
        description: d.description || p.description,
        releaseYear: d.releaseYear || p.releaseYear,
        duration: d.duration || p.duration,
        rating: d.imdbRating || p.rating,
        category: d.category || p.category,
        language: d.language || p.language,
        director: d.director || p.director,
        genres: Array.isArray(d.genres) ? d.genres.join(", ") : p.genres,
      }));
      toast.success("Metadata generated with Gemini!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Gemini generation failed");
    }
  };

  const handleSaveMovie = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: movieForm.title.trim(),
        description: movieForm.description.trim(),
        poster:
          movieForm.poster.trim() ||
          `https://placehold.co/600x900/f1f5f9/0f172a?text=${encodeURIComponent(
            movieForm.title
          )}`,
        backdrop: movieForm.backdrop.trim(),
        trailerUrl: movieForm.trailerUrl.trim(),
        releaseYear: Number(movieForm.releaseYear),
        duration: Number(movieForm.duration || 0),
        rating: Number(movieForm.rating || 0),
        imdbRating: Number(movieForm.rating || 0),
        category: movieForm.category,
        language: movieForm.language.trim() || "Hindi",
        director: movieForm.director.trim(),
        genres: movieForm.genres
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean),
        quality: movieForm.quality
          .split(",")
          .map((q) => q.trim())
          .filter(Boolean),
        isFeatured: Boolean(movieForm.isFeatured),
        isTrending: Boolean(movieForm.isTrending),
        isTopRated: Boolean(movieForm.isTopRated),
        status: movieForm.status,
        downloadLinks: parseDownloadLinks(movieForm.downloadLinksText),
      };

      if (editingMovieId) {
        await api.put(`/admin/movies/${editingMovieId}`, payload);
        toast.success("Movie updated!");
      } else {
        await api.post("/admin/movies", payload);
        toast.success("Movie created!");
      }
      setEditingMovieId(null);
      setMovieForm(EMPTY_MOVIE_FORM);
      queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to save movie");
    }
  };

  const handleToggleMovieFlag = async (movie, field) => {
    try {
      const nextVal =
        field === "status"
          ? movie.status === "active"
            ? "inactive"
            : "active"
          : !movie[field];
      await api.put(`/admin/movies/${movie._id}`, { [field]: nextVal });
      queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
      toast.success("Updated!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Update failed");
    }
  };

  const handleDeleteMovie = async (id) => {
    if (!window.confirm("Delete this movie?")) return;
    await api.delete(`/admin/movies/${id}`);
    toast.success("Movie deleted");
    queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
          {editingMovieId ? "Edit Movie" : "Movies Management"}
        </h1>
        {editingMovieId && (
          <button
            type="button"
            onClick={() => {
              setEditingMovieId(null);
              setMovieForm(EMPTY_MOVIE_FORM);
            }}
            className="text-xs font-semibold text-red-600 hover:underline"
          >
            Cancel Edit
          </button>
        )}
      </div>

      <form
        onSubmit={handleSaveMovie}
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            required
            value={movieForm.title}
            onChange={(e) => setMovieForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="Movie title"
            className="flex-1 min-w-[200px] bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={handleGeminiGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Sparkles size={14} /> Fill with Gemini
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={movieForm.category}
            onChange={(e) => setMovieForm((p) => ({ ...p, category: e.target.value }))}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          >
            {MOVIE_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.label}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={movieForm.releaseYear}
            onChange={(e) =>
              setMovieForm((p) => ({ ...p, releaseYear: Number(e.target.value) }))
            }
            placeholder="Release Year"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={movieForm.language}
            onChange={(e) => setMovieForm((p) => ({ ...p, language: e.target.value }))}
            placeholder="Language (Hindi / English)"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={movieForm.director}
            onChange={(e) => setMovieForm((p) => ({ ...p, director: e.target.value }))}
            placeholder="Director"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="number"
            value={movieForm.duration}
            onChange={(e) =>
              setMovieForm((p) => ({ ...p, duration: Number(e.target.value) }))
            }
            placeholder="Runtime (min)"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="number"
            step="0.1"
            min="0"
            max="10"
            value={movieForm.rating}
            onChange={(e) =>
              setMovieForm((p) => ({ ...p, rating: Number(e.target.value) }))
            }
            placeholder="Rating (0-10)"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={movieForm.poster}
            onChange={(e) => setMovieForm((p) => ({ ...p, poster: e.target.value }))}
            placeholder="Poster URL"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={movieForm.trailerUrl}
            onChange={(e) => setMovieForm((p) => ({ ...p, trailerUrl: e.target.value }))}
            placeholder="Official Trailer URL"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={movieForm.genres}
            onChange={(e) => setMovieForm((p) => ({ ...p, genres: e.target.value }))}
            placeholder="Genres (comma separated)"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={movieForm.quality}
            onChange={(e) => setMovieForm((p) => ({ ...p, quality: e.target.value }))}
            placeholder="Quality (4K, 1080p, 720p, 480p)"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
        </div>

        <textarea
          rows={3}
          required
          value={movieForm.description}
          onChange={(e) => setMovieForm((p) => ({ ...p, description: e.target.value }))}
          placeholder="Movie synopsis..."
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />

        <textarea
          rows={2}
          value={movieForm.downloadLinksText}
          onChange={(e) =>
            setMovieForm((p) => ({ ...p, downloadLinksText: e.target.value }))
          }
          placeholder="Optional verified format links (one per line): 1080p | 2.2 GB | https://..."
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-xs font-mono"
        />

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
          {[
            { key: "isFeatured", label: "Featured" },
            { key: "isTrending", label: "Trending" },
            { key: "isTopRated", label: "Top Rated" },
          ].map((flag) => (
            <label key={flag.key} className="inline-flex items-center gap-1.5">
              <input
                type="checkbox"
                checked={movieForm[flag.key]}
                onChange={(e) =>
                  setMovieForm((p) => ({ ...p, [flag.key]: e.target.checked }))
                }
              />
              {flag.label}
            </label>
          ))}
        </div>

        <button type="submit" className="btn-primary px-5 py-2 rounded text-sm font-semibold">
          {editingMovieId ? "Update Movie" : "Add Movie"}
        </button>
      </form>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {(moviesData?.movies || []).map((m) => (
          <div key={m._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white">{m.title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {m.category} • {m.releaseYear} • {m.status}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleToggleMovieFlag(m, "isFeatured")}
                className={`px-2 py-1 rounded text-[11px] font-semibold ${
                  m.isFeatured
                    ? "bg-amber-100 text-amber-800"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                Featured
              </button>
              <button
                type="button"
                onClick={() => handleToggleMovieFlag(m, "isTrending")}
                className={`px-2 py-1 rounded text-[11px] font-semibold ${
                  m.isTrending
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                Trending
              </button>
              <button
                type="button"
                onClick={() => handleToggleMovieFlag(m, "status")}
                className={`px-2 py-1 rounded text-[11px] font-semibold ${
                  m.status === "active"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {m.status === "active" ? "Published" : "Hidden"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingMovieId(m._id);
                  setMovieForm({
                    title: m.title || "",
                    description: m.description || "",
                    poster: m.poster || "",
                    backdrop: m.backdrop || "",
                    trailerUrl: m.trailerUrl || "",
                    releaseYear: m.releaseYear || 2025,
                    duration: m.duration || 140,
                    rating: m.rating || 7.5,
                    category: m.category || "bollywood",
                    language: m.language || "Hindi",
                    director: m.director || "",
                    genres: (m.genres || []).join(", "),
                    quality: (m.quality || []).join(", "),
                    isFeatured: Boolean(m.isFeatured),
                    isTrending: Boolean(m.isTrending),
                    isTopRated: Boolean(m.isTopRated),
                    status: m.status || "active",
                    downloadLinksText: (m.downloadLinks || [])
                      .map((d) => `${d.quality} | ${d.size || ""} | ${d.url}`)
                      .join("\n"),
                  });
                }}
                className="p-1.5 text-slate-500 hover:text-blue-600"
                aria-label="Edit movie"
              >
                <Edit3 size={15} />
              </button>
              <button
                type="button"
                onClick={() => handleDeleteMovie(m._id)}
                className="p-1.5 text-slate-400 hover:text-red-600"
                aria-label="Delete movie"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
