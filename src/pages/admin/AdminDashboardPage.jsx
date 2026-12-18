import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  Film,
  FileText,
  MessageSquare,
  Users,
  Image as ImageIcon,
  Mail,
  Settings,
  Tag,
  Trash2,
  Sparkles,
  Check,
  X,
  ArrowLeft,
  Edit3,
  Shield,
  Sun,
  Moon,
  Copy,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { MOVIE_CATEGORIES } from "../../constants/categories";
import { useThemeStore } from "../../store/themeStore";
import { useDocumentMeta } from "../../utils/seo";

const NAV_TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "movies", label: "Movies", icon: Film },
  { id: "blogs", label: "Blogs", icon: FileText },
  { id: "categories", label: "Categories", icon: Tag },
  { id: "moderation", label: "Moderation", icon: MessageSquare },
  { id: "users", label: "Users & Roles", icon: Users },
  { id: "media", label: "Media", icon: ImageIcon },
  { id: "newsletter", label: "Newsletter", icon: Mail },
  { id: "audit", label: "Audit Logs", icon: Shield },
  { id: "settings", label: "Settings", icon: Settings },
];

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

const EMPTY_BLOG_FORM = {
  title: "",
  excerpt: "",
  content: "",
  featuredImage: "",
  category: "news",
  status: "published",
};

export default function AdminDashboardPage() {
  useDocumentMeta({ title: "Admin Dashboard — AtoZ Movies", noIndex: true });
  const [tab, setTab] = useState("overview");
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useThemeStore();

  const { data: dashData } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => (await api.get("/admin/dashboard")).data,
  });

  const { data: moviesData } = useQuery({
    queryKey: ["admin-movies"],
    enabled: tab === "movies",
    queryFn: async () => (await api.get("/admin/movies")).data,
  });

  const { data: blogsData } = useQuery({
    queryKey: ["admin-blogs"],
    enabled: tab === "blogs",
    queryFn: async () => (await api.get("/admin/blogs")).data,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["admin-categories"],
    enabled: tab === "categories",
    queryFn: async () => (await api.get("/admin/categories")).data,
  });

  const { data: modData } = useQuery({
    queryKey: ["admin-reviews"],
    enabled: tab === "moderation",
    queryFn: async () => (await api.get("/admin/reviews")).data,
  });

  const { data: usersData } = useQuery({
    queryKey: ["admin-users"],
    enabled: tab === "users",
    queryFn: async () => (await api.get("/admin/users")).data,
  });

  const { data: mediaData } = useQuery({
    queryKey: ["admin-media"],
    enabled: tab === "media",
    queryFn: async () => (await api.get("/uploads")).data,
  });

  const { data: newsData } = useQuery({
    queryKey: ["admin-newsletter"],
    enabled: tab === "newsletter",
    queryFn: async () => (await api.get("/admin/newsletter")).data,
  });

  const { data: auditData } = useQuery({
    queryKey: ["admin-audit"],
    enabled: tab === "audit",
    queryFn: async () => (await api.get("/admin/audit-logs")).data,
  });

  const { data: settingsData } = useQuery({
    queryKey: ["admin-settings"],
    enabled: tab === "settings",
    queryFn: async () => (await api.get("/admin/settings")).data,
  });

  const [editingMovieId, setEditingMovieId] = useState(null);
  const [movieForm, setMovieForm] = useState(EMPTY_MOVIE_FORM);

  const [editingBlogId, setEditingBlogId] = useState(null);
  const [blogForm, setBlogForm] = useState(EMPTY_BLOG_FORM);

  const [catName, setCatName] = useState("");
  const [settingsDraft, setSettingsDraft] = useState(null);

  const parseDownloadLinks = (text) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [quality, size, url] = line.split("|").map((s) => s.trim());
        return { quality, size: size || "", url };
      })
      .filter((d) => d.quality && d.url);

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

  const handleSaveBlog = async (e) => {
    e.preventDefault();
    try {
      if (editingBlogId) {
        await api.put(`/admin/blogs/${editingBlogId}`, blogForm);
        toast.success("Blog updated!");
      } else {
        await api.post("/admin/blogs", blogForm);
        toast.success("Blog article saved!");
      }
      setEditingBlogId(null);
      setBlogForm(EMPTY_BLOG_FORM);
      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to save blog");
    }
  };

  const handleUploadMedia = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api.post("/uploads", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Uploaded to Cloudinary!");
      queryClient.invalidateQueries({ queryKey: ["admin-media"] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Upload failed");
    }
  };

  const stats = dashData?.stats || {};
  const currentSettings = settingsDraft || settingsData?.settings || {};

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put("/admin/settings", {
        siteName: currentSettings.siteName,
        tagline: currentSettings.tagline,
        contactEmail: currentSettings.contactEmail,
        featureFlags: currentSettings.featureFlags,
      });
      toast.success("Site settings saved!");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to save settings");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white dark:bg-slate-900 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col">
        <div className="flex items-center justify-between mb-4 md:mb-6">
          <span className="font-display font-bold text-xl text-slate-900 dark:text-white">
            ATOZ <span className="text-red-600">ADMIN</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-1.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
            >
              {theme === "dark" ? <Sun size={14} /> : <Moon size={14} />}
            </button>
            <Link
              to="/"
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-red-600 inline-flex items-center gap-1"
            >
              <ArrowLeft size={13} /> Site
            </Link>
          </div>
        </div>
        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-1">
          {NAV_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs sm:text-sm font-medium shrink-0 transition-colors ${
                  active
                    ? "bg-red-600 text-white"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full">
        {tab === "overview" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Dashboard Overview
            </h1>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: "Total Movies", val: stats.totalMovies ?? 0 },
                { label: "Published Movies", val: stats.publishedMovies ?? 0 },
                { label: "Registered Users", val: stats.totalUsers ?? 0 },
                { label: "Blog Articles", val: stats.totalBlogs ?? 0 },
                { label: "Pending Reviews", val: stats.pendingReviews ?? 0 },
                { label: "Pending Comments", val: stats.pendingComments ?? 0 },
                { label: "Subscribers", val: stats.totalSubscribers ?? 0 },
              ].map((s) => (
                <div
                  key={s.label}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4"
                >
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {s.label}
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                    {s.val}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "movies" && (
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
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, title: e.target.value }))
                  }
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
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, category: e.target.value }))
                  }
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
                    setMovieForm((p) => ({
                      ...p,
                      releaseYear: Number(e.target.value),
                    }))
                  }
                  placeholder="Release Year"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={movieForm.language}
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, language: e.target.value }))
                  }
                  placeholder="Language (Hindi / English)"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={movieForm.director}
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, director: e.target.value }))
                  }
                  placeholder="Director"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  value={movieForm.duration}
                  onChange={(e) =>
                    setMovieForm((p) => ({
                      ...p,
                      duration: Number(e.target.value),
                    }))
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
                    setMovieForm((p) => ({
                      ...p,
                      rating: Number(e.target.value),
                    }))
                  }
                  placeholder="Rating (0-10)"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={movieForm.poster}
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, poster: e.target.value }))
                  }
                  placeholder="Poster URL"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={movieForm.trailerUrl}
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, trailerUrl: e.target.value }))
                  }
                  placeholder="Official Trailer URL"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={movieForm.genres}
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, genres: e.target.value }))
                  }
                  placeholder="Genres (comma separated: Action, Drama)"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={movieForm.quality}
                  onChange={(e) =>
                    setMovieForm((p) => ({ ...p, quality: e.target.value }))
                  }
                  placeholder="Quality (4K, 1080p, 720p, 480p)"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
              </div>

              <textarea
                rows={3}
                required
                value={movieForm.description}
                onChange={(e) =>
                  setMovieForm((p) => ({ ...p, description: e.target.value }))
                }
                placeholder="Movie synopsis..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />

              <textarea
                rows={2}
                value={movieForm.downloadLinksText}
                onChange={(e) =>
                  setMovieForm((p) => ({
                    ...p,
                    downloadLinksText: e.target.value,
                  }))
                }
                placeholder="Optional verified format links (one per line): 1080p | 2.2 GB | https://..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-xs font-mono"
              />

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={movieForm.isFeatured}
                    onChange={(e) =>
                      setMovieForm((p) => ({
                        ...p,
                        isFeatured: e.target.checked,
                      }))
                    }
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={movieForm.isTrending}
                    onChange={(e) =>
                      setMovieForm((p) => ({
                        ...p,
                        isTrending: e.target.checked,
                      }))
                    }
                  />
                  Trending
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={movieForm.isTopRated}
                    onChange={(e) =>
                      setMovieForm((p) => ({
                        ...p,
                        isTopRated: e.target.checked,
                      }))
                    }
                  />
                  Top Rated
                </label>
              </div>

              <button
                type="submit"
                className="btn-primary px-5 py-2 rounded text-sm font-semibold"
              >
                {editingMovieId ? "Update Movie" : "Add Movie"}
              </button>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {(moviesData?.movies || []).map((m) => (
                <div
                  key={m._id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">
                      {m.title}
                    </p>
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
        )}

        {tab === "blogs" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              {editingBlogId ? "Edit Blog Article" : "Blog Management"}
            </h1>
            <form
              onSubmit={handleSaveBlog}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
            >
              <input
                type="text"
                required
                value={blogForm.title}
                onChange={(e) =>
                  setBlogForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Article title"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={blogForm.featuredImage}
                  onChange={(e) =>
                    setBlogForm((p) => ({
                      ...p,
                      featuredImage: e.target.value,
                    }))
                  }
                  placeholder="Cover image URL"
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                />
                <select
                  value={blogForm.category}
                  onChange={(e) =>
                    setBlogForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                >
                  <option value="news">News</option>
                  <option value="reviews">Reviews</option>
                  <option value="lists">Top Lists</option>
                  <option value="guides">Guides</option>
                </select>
                <select
                  value={blogForm.status}
                  onChange={(e) =>
                    setBlogForm((p) => ({ ...p, status: e.target.value }))
                  }
                  className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
                >
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
              <input
                type="text"
                required
                value={blogForm.excerpt}
                onChange={(e) =>
                  setBlogForm((p) => ({ ...p, excerpt: e.target.value }))
                }
                placeholder="Short excerpt"
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                required
                value={blogForm.content}
                onChange={(e) =>
                  setBlogForm((p) => ({ ...p, content: e.target.value }))
                }
                placeholder="Full article content..."
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="btn-primary px-5 py-2 rounded text-sm font-semibold"
                >
                  {editingBlogId ? "Update Article" : "Save Article"}
                </button>
                {editingBlogId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBlogId(null);
                      setBlogForm(EMPTY_BLOG_FORM);
                    }}
                    className="px-4 py-2 rounded text-sm bg-slate-200 dark:bg-slate-800"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {(blogsData?.posts || []).map((b) => (
                <div
                  key={b._id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-sm text-slate-900 dark:text-white">
                      {b.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {b.status} • {b.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingBlogId(b._id);
                        setBlogForm({
                          title: b.title || "",
                          excerpt: b.excerpt || "",
                          content: b.content || "",
                          featuredImage: b.featuredImage || "",
                          category: b.category || "news",
                          status: b.status || "published",
                        });
                      }}
                      className="text-slate-500 hover:text-blue-600"
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/admin/blogs/${b._id}`);
                        queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
                        toast.success("Deleted");
                      }}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "categories" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Categories
            </h1>
            <div className="flex gap-2">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="New category name"
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!catName.trim()) return;
                  await api.post("/admin/categories", { name: catName });
                  setCatName("");
                  queryClient.invalidateQueries({
                    queryKey: ["admin-categories"],
                  });
                  toast.success("Category created");
                }}
                className="btn-primary px-4 py-2 rounded text-sm font-semibold"
              >
                Add
              </button>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {(categoriesData?.categories || []).map((c) => (
                <div
                  key={c._id}
                  className="p-4 flex justify-between items-center text-sm"
                >
                  <span className="font-medium text-slate-900 dark:text-white">
                    {c.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.put(`/admin/categories/${c._id}`, {
                          isActive: !c.isActive,
                        });
                        queryClient.invalidateQueries({
                          queryKey: ["admin-categories"],
                        });
                      }}
                      className="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-800"
                    >
                      {c.isActive ? "Active" : "Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.delete(`/admin/categories/${c._id}`);
                          queryClient.invalidateQueries({
                            queryKey: ["admin-categories"],
                          });
                        } catch (err) {
                          toast.error(
                            err.response?.data?.error || "Cannot delete"
                          );
                        }
                      }}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "moderation" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Reviews &amp; Comments Moderation
            </h1>
            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase text-slate-500">
                Movie Reviews
              </h2>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                {(modData?.reviews || []).map((r) => (
                  <div
                    key={r._id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {r.movie?.title} — {r.user?.name} ({r.rating}/10) [{r.status}]
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {r.content}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/admin/reviews/${r._id}`, {
                            decision: "approved",
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["admin-reviews"],
                          });
                        }}
                        className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/admin/reviews/${r._id}`, {
                            decision: "rejected",
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["admin-reviews"],
                          });
                        }}
                        className="p-1.5 rounded bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xs font-bold uppercase text-slate-500">
                Blog Comments
              </h2>
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                {(modData?.comments || []).map((c) => (
                  <div
                    key={c._id}
                    className="p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {c.blog?.title} — {c.user?.name} [
                        {c.isApproved ? "approved" : "pending"}]
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {c.content}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/admin/comments/${c._id}`, {
                            isApproved: true,
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["admin-reviews"],
                          });
                        }}
                        className="p-1.5 rounded bg-emerald-50 text-emerald-700"
                      >
                        <Check size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/admin/comments/${c._id}`, {
                            isApproved: false,
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["admin-reviews"],
                          });
                        }}
                        className="p-1.5 rounded bg-red-50 text-red-700"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Users &amp; Roles Management
            </h1>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {(usersData?.users || []).map((u) => (
                <div
                  key={u._id}
                  className="p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {u.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {u.email} • {u.isBanned ? "Banned" : "Active"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={u.role}
                      onChange={async (e) => {
                        try {
                          await api.patch(`/admin/users/${u._id}`, {
                            role: e.target.value,
                          });
                          queryClient.invalidateQueries({
                            queryKey: ["admin-users"],
                          });
                          toast.success("Role updated");
                        } catch (err) {
                          toast.error(
                            err.response?.data?.error || "Role update failed"
                          );
                        }
                      }}
                      className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs"
                    >
                      <option value="user">user</option>
                      <option value="moderator">moderator</option>
                      <option value="admin">admin</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/admin/users/${u._id}`, {
                          isBanned: !u.isBanned,
                        });
                        queryClient.invalidateQueries({
                          queryKey: ["admin-users"],
                        });
                      }}
                      className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-red-50 hover:text-red-600"
                    >
                      {u.isBanned ? "Unban" : "Ban"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "media" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Media Library (Cloudinary)
            </h1>
            <input
              type="file"
              accept="image/*"
              onChange={handleUploadMedia}
              className="block text-sm text-slate-600 dark:text-slate-300"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(mediaData?.media || []).map((m) => (
                <div
                  key={m._id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
                >
                  <img
                    src={m.url}
                    alt={m.name}
                    className="w-full h-32 object-cover"
                  />
                  <div className="p-2 flex justify-between items-center text-xs gap-1">
                    <span className="truncate">{m.name}</span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(m.url);
                          toast.success("URL copied!");
                        }}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.delete(`/uploads/${m._id}`);
                          queryClient.invalidateQueries({
                            queryKey: ["admin-media"],
                          });
                        }}
                        className="text-red-600"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "newsletter" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
                Newsletter Subscribers ({newsData?.subscribers?.length || 0})
              </h1>
              <a
                href={`${
                  import.meta.env.VITE_API_BASE_URL || "/api/v1"
                }/admin/newsletter/export`}
                className="px-3 py-1.5 rounded bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Export CSV
              </a>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {(newsData?.subscribers || []).map((s) => (
                <div key={s._id} className="p-3 text-sm">
                  {s.email}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Admin Audit Logs
            </h1>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
              {(auditData?.logs || []).map((l) => (
                <div
                  key={l._id}
                  className="p-3 flex flex-wrap justify-between gap-2 text-xs text-slate-600 dark:text-slate-400"
                >
                  <span>
                    <strong className="text-slate-900 dark:text-white">
                      {l.actorEmail}
                    </strong>{" "}
                    — {l.action} ({l.targetType})
                  </span>
                  <span>{new Date(l.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "settings" && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-xl space-y-4"
          >
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
              Site Settings
            </h1>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Site Name
              </label>
              <input
                type="text"
                value={currentSettings.siteName || ""}
                onChange={(e) =>
                  setSettingsDraft({
                    ...currentSettings,
                    siteName: e.target.value,
                  })
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={currentSettings.tagline || ""}
                onChange={(e) =>
                  setSettingsDraft({
                    ...currentSettings,
                    tagline: e.target.value,
                  })
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={currentSettings.contactEmail || ""}
                onChange={(e) =>
                  setSettingsDraft({
                    ...currentSettings,
                    contactEmail: e.target.value,
                  })
                }
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={Boolean(
                  currentSettings.featureFlags?.maintenanceMode
                )}
                onChange={(e) =>
                  setSettingsDraft({
                    ...currentSettings,
                    featureFlags: {
                      ...(currentSettings.featureFlags || {}),
                      maintenanceMode: e.target.checked,
                    },
                  })
                }
              />
              Maintenance Mode
            </label>
            <div>
              <button
                type="submit"
                className="btn-primary px-5 py-2 rounded text-sm font-semibold"
              >
                Save Settings
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
