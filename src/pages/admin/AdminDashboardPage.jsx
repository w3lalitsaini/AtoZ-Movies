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
  ArrowLeft,
  Shield,
  Sun,
  Moon,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useThemeStore } from "../../store/themeStore";
import { useDocumentMeta } from "../../utils/seo";
import AdminMoviesTab from "../../components/admin/AdminMoviesTab";
import AdminBlogsTab from "../../components/admin/AdminBlogsTab";
import AdminModerationTab from "../../components/admin/AdminModerationTab";
import AdminUsersTab from "../../components/admin/AdminUsersTab";
import AdminMediaTab from "../../components/admin/AdminMediaTab";
import AdminSettingsTab from "../../components/admin/AdminSettingsTab";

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

export default function AdminDashboardPage() {
  useDocumentMeta({ title: "Admin Dashboard — AtoZ Movies", noIndex: true });
  const [tab, setTab] = useState("overview");
  const queryClient = useQueryClient();
  const { theme, toggleTheme } = useThemeStore();
  const [catName, setCatName] = useState("");

  const { data: dashData } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => (await api.get("/admin/dashboard")).data,
  });

  const { data: categoriesData } = useQuery({
    queryKey: ["admin-categories"],
    enabled: tab === "categories",
    queryFn: async () => (await api.get("/admin/categories")).data,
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

  const stats = dashData?.stats || {};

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

        {tab === "movies" && <AdminMoviesTab />}
        {tab === "blogs" && <AdminBlogsTab />}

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
                  try {
                    await api.post("/admin/categories", { name: catName });
                    setCatName("");
                    queryClient.invalidateQueries({
                      queryKey: ["admin-categories"],
                    });
                    toast.success("Category created");
                  } catch (err) {
                    toast.error(
                      err.response?.data?.error || "Failed to create category"
                    );
                  }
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

        {tab === "moderation" && <AdminModerationTab />}
        {tab === "users" && <AdminUsersTab />}
        {tab === "media" && <AdminMediaTab />}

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

        {tab === "settings" && <AdminSettingsTab />}
      </main>
    </div>
  );
}
