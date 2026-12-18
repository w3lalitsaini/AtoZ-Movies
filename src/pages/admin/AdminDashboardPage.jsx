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
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { MOVIE_CATEGORIES } from "../../constants/categories";
import { useDocumentMeta } from "../../utils/seo";

const NAV_TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "movies", label: "Movies", icon: Film },
  { id: "blogs", label: "Blogs", icon: FileText },
  { id: "categories", label: "Categories", icon: Tag },
  { id: "moderation", label: "Moderation", icon: MessageSquare },
  { id: "users", label: "Users", icon: Users },
  { id: "media", label: "Media", icon: ImageIcon },
  { id: "newsletter", label: "Newsletter", icon: Mail },
  { id: "audit", label: "Audit Logs", icon: Settings },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function AdminDashboardPage() {
  useDocumentMeta({ title: "Admin Dashboard — AtoZ Movies", noIndex: true });
  const [tab, setTab] = useState("overview");
  const queryClient = useQueryClient();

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

  const { data: settingsData } = useQuery({
    queryKey: ["admin-settings"],
    enabled: tab === "settings",
    queryFn: async () => (await api.get("/admin/settings")).data,
  });

  const { data: auditData } = useQuery({
    queryKey: ["admin-audit"],
    enabled: tab === "audit",
    queryFn: async () => (await api.get("/admin/audit-logs")).data,
  });

  // Movie Form
  const [movieForm, setMovieForm] = useState({
    title: "",
    description: "",
    poster: "",
    releaseYear: new Date().getFullYear(),
    category: "bollywood",
    language: "Hindi",
    director: "",
    genres: "",
  });

  // Blog Form
  const [blogForm, setBlogForm] = useState({
    title: "",
    excerpt: "",
    content: "",
    category: "news",
    status: "published",
  });

  // Category Form
  const [catName, setCatName] = useState("");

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

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/movies", {
        ...movieForm,
        genres: movieForm.genres
          .split(",")
          .map((g) => g.trim())
          .filter(Boolean),
        poster:
          movieForm.poster.trim() ||
          `https://placehold.co/600x900/f1f5f9/0f172a?text=${encodeURIComponent(
            movieForm.title
          )}`,
      });
      toast.success("Movie created!");
      setMovieForm({
        title: "",
        description: "",
        poster: "",
        releaseYear: new Date().getFullYear(),
        category: "bollywood",
        language: "Hindi",
        director: "",
        genres: "",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
      queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to create movie");
    }
  };

  const handleDeleteMovie = async (id) => {
    if (!window.confirm("Delete this movie?")) return;
    await api.delete(`/admin/movies/${id}`);
    toast.success("Movie deleted");
    queryClient.invalidateQueries({ queryKey: ["admin-movies"] });
  };

  const handleCreateBlog = async (e) => {
    e.preventDefault();
    try {
      await api.post("/admin/blogs", blogForm);
      toast.success("Blog article saved!");
      setBlogForm({
        title: "",
        excerpt: "",
        content: "",
        category: "news",
        status: "published",
      });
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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-slate-200 p-4 flex flex-col">
        <div className="flex items-center justify-between mb-6">
          <span className="font-display font-bold text-xl text-slate-900">
            ATOZ <span className="text-red-600">ADMIN</span>
          </span>
          <Link to="/" className="text-xs text-slate-500 hover:text-red-600 inline-flex items-center gap-1">
            <ArrowLeft size={13} /> Site
          </Link>
        </div>
        <nav className="flex md:flex-col gap-1 overflow-x-auto">
          {NAV_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium shrink-0 transition-colors ${
                  active
                    ? "bg-red-600 text-white"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <Icon size={16} /> {t.label}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 p-6 sm:p-8 max-w-6xl">
        {tab === "overview" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
              Dashboard Overview
            </h1>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: "Total Movies", val: stats.totalMovies ?? 0 },
                { label: "Published Movies", val: stats.publishedMovies ?? 0 },
                { label: "Registered Users", val: stats.totalUsers ?? 0 },
                { label: "Blog Articles", val: stats.totalBlogs ?? 0 },
                { label: "Pending Reviews", val: stats.pendingReviews ?? 0 },
                { label: "Pending Comments", val: stats.pendingComments ?? 0 },
                { label: "Subscribers", val: stats.totalSubscribers ?? 0 },
              ].map((s) => (
                <div key={s.label} className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs font-medium text-slate-500">{s.label}</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{s.val}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "movies" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
              Movies Management
            </h1>
            <form onSubmit={handleCreateMovie} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  required
                  value={movieForm.title}
                  onChange={(e) => setMovieForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Movie title"
                  className="flex-1 min-w-[200px] bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={handleGeminiGenerate}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                >
                  <Sparkles size={14} /> Fill with Gemini
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={movieForm.category}
                  onChange={(e) => setMovieForm((p) => ({ ...p, category: e.target.value }))}
                  className="bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
                >
                  {MOVIE_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.label}</option>
                  ))}
                </select>
                <input
                  type="number"
                  value={movieForm.releaseYear}
                  onChange={(e) => setMovieForm((p) => ({ ...p, releaseYear: Number(e.target.value) }))}
                  placeholder="Release Year"
                  className="bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={movieForm.poster}
                  onChange={(e) => setMovieForm((p) => ({ ...p, poster: e.target.value }))}
                  placeholder="Poster URL (optional)"
                  className="bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
                />
              </div>
              <textarea
                rows={3}
                required
                value={movieForm.description}
                onChange={(e) => setMovieForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Movie synopsis..."
                className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
              />
              <button type="submit" className="btn-primary px-5 py-2 rounded text-sm font-semibold">
                Add Movie
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(moviesData?.movies || []).map((m) => (
                <div key={m._id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{m.title}</p>
                    <p className="text-xs text-slate-500">
                      {m.category} • {m.releaseYear} • {m.status}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteMovie(m._id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "blogs" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
              Blog Management
            </h1>
            <form onSubmit={handleCreateBlog} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <input
                type="text"
                required
                value={blogForm.title}
                onChange={(e) => setBlogForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Article title"
                className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={blogForm.excerpt}
                onChange={(e) => setBlogForm((p) => ({ ...p, excerpt: e.target.value }))}
                placeholder="Short excerpt"
                className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
              />
              <textarea
                rows={4}
                required
                value={blogForm.content}
                onChange={(e) => setBlogForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="Full article content..."
                className="w-full bg-slate-50 border border-slate-200 rounded px-3 py-2 text-sm"
              />
              <button type="submit" className="btn-primary px-5 py-2 rounded text-sm font-semibold">
                Publish Article
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(blogsData?.posts || []).map((b) => (
                <div key={b._id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{b.title}</p>
                    <p className="text-xs text-slate-500">{b.status} • {b.category}</p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/admin/blogs/${b._id}`);
                      queryClient.invalidateQueries({ queryKey: ["admin-blogs"] });
                      toast.success("Deleted");
                    }}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "categories" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">Categories</h1>
            <div className="flex gap-2">
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="New category name"
                className="bg-white border border-slate-200 rounded px-3 py-2 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!catName.trim()) return;
                  await api.post("/admin/categories", { name: catName });
                  setCatName("");
                  queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
                  toast.success("Category created");
                }}
                className="btn-primary px-4 py-2 rounded text-sm font-semibold"
              >
                Add
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(categoriesData?.categories || []).map((c) => (
                <div key={c._id} className="p-4 flex justify-between text-sm">
                  <span className="font-medium text-slate-900">{c.name}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/admin/categories/${c._id}`);
                      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
                    }}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "moderation" && (
          <div className="space-y-6">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
              Reviews &amp; Comments Moderation
            </h1>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(modData?.reviews || []).map((r) => (
                <div key={r._id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {r.movie?.title} — {r.user?.name} ({r.rating}/10)
                    </p>
                    <p className="text-xs text-slate-600">{r.content}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/admin/reviews/${r._id}`, { decision: "approved" });
                        queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
                      }}
                      className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.patch(`/admin/reviews/${r._id}`, { decision: "rejected" });
                        queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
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
        )}

        {tab === "users" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">Users</h1>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(usersData?.users || []).map((u) => (
                <div key={u._id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">
                      {u.email} • {u.role} • {u.isBanned ? "Banned" : "Active"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/admin/users/${u._id}`, { isBanned: !u.isBanned });
                      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
                    }}
                    className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 hover:bg-red-50 hover:text-red-600"
                  >
                    {u.isBanned ? "Unban" : "Ban"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "media" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">Media Library</h1>
            <input
              type="file"
              accept="image/*"
              onChange={handleUploadMedia}
              className="block text-sm text-slate-600"
            />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {(mediaData?.media || []).map((m) => (
                <div key={m._id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <img src={m.url} alt={m.name} className="w-full h-32 object-cover" />
                  <div className="p-2 flex justify-between items-center text-xs">
                    <span className="truncate">{m.name}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/uploads/${m._id}`);
                        queryClient.invalidateQueries({ queryKey: ["admin-media"] });
                      }}
                      className="text-red-600"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "newsletter" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
                Newsletter Subscribers ({newsData?.subscribers?.length || 0})
              </h1>
              <a
                href={`${import.meta.env.VITE_API_BASE_URL || "/api/v1"}/admin/newsletter/export`}
                className="px-3 py-1.5 rounded bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                Export CSV
              </a>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(newsData?.subscribers || []).map((s) => (
                <div key={s._id} className="p-3 text-sm text-slate-700">
                  {s.email}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "audit" && (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
              Admin Audit Logs
            </h1>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {(auditData?.logs || []).map((l) => (
                <div key={l._id} className="p-3 flex justify-between text-xs text-slate-600">
                  <span>
                    <strong className="text-slate-900">{l.actorEmail}</strong> — {l.action} ({l.targetType})
                  </span>
                  <span>{new Date(l.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "settings" && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 max-w-xl space-y-3">
            <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
              Site Settings
            </h1>
            <p className="text-sm text-slate-600">
              Site Name: <strong>{settingsData?.settings?.siteName || "AtoZ Movies"}</strong>
            </p>
            <p className="text-xs text-slate-500">
              {settingsData?.settings?.tagline}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}
