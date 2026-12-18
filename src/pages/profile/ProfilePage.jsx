import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { User, Heart, Bookmark, MessageSquare, Key, LogOut, History } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import MovieCard from "../../components/movie/MovieCard";
import { useDocumentMeta } from "../../utils/seo";

export default function ProfilePage() {
  useDocumentMeta({ title: "My Profile — AtoZ Movies", noIndex: true });
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "profile";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout, setUser } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ["user-profile"],
    queryFn: async () => (await api.get("/users/profile")).data,
  });

  const { data: reviewsData } = useQuery({
    queryKey: ["user-reviews"],
    queryFn: async () => (await api.get("/users/reviews")).data,
  });

  const { data: historyData } = useQuery({
    queryKey: ["user-history"],
    queryFn: async () => (await api.get("/users/history")).data,
  });

  const profile = data?.user;
  const [name, setName] = useState(null);
  const [bio, setBio] = useState(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const displayName = name ?? profile?.name ?? "";
  const displayBio = bio ?? profile?.bio ?? "";

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data: res } = await api.put("/users/profile", {
        name: displayName,
        bio: displayBio,
      });
      setUser(res.user);
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Update failed");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put("/users/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated!");
    } catch (err) {
      toast.error(err.response?.data?.error || "Password update failed");
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-64 bg-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  const tabs = [
    { id: "profile", label: "Profile", icon: User },
    { id: "watchlist", label: `Watchlist (${profile?.watchlist?.length || 0})`, icon: Bookmark },
    { id: "favorites", label: `Favorites (${profile?.favorites?.length || 0})`, icon: Heart },
    { id: "history", label: `History (${historyData?.history?.length || 0})`, icon: History },
    { id: "reviews", label: `My Reviews (${reviewsData?.reviews?.length || 0})`, icon: MessageSquare },
    { id: "security", label: "Password", icon: Key },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-red-600 text-white font-bold text-xl flex items-center justify-center">
            {profile?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">{profile?.name}</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">{profile?.email}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 hover:text-red-600 rounded-md"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSearchParams({ tab: t.id })}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold border transition-colors ${
                active
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "profile" && (
        <form onSubmit={handleSaveProfile} className="bg-white border border-slate-200 rounded-xl p-6 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Edit Profile</h2>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm outline-none focus:border-red-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              value={displayBio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm outline-none focus:border-red-500"
            />
          </div>
          <button type="submit" className="btn-primary px-5 py-2.5 rounded-md text-sm font-semibold">
            Save Changes
          </button>
        </form>
      )}

      {tab === "watchlist" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {(profile?.watchlist || []).length === 0 ? (
            <p className="text-slate-500 text-sm col-span-full">Your watchlist is empty.</p>
          ) : (
            profile.watchlist.map((m) => <MovieCard key={m._id} movie={m} />)
          )}
        </div>
      )}

      {tab === "favorites" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {(profile?.favorites || []).length === 0 ? (
            <p className="text-slate-500 text-sm col-span-full">No favorite movies saved yet.</p>
          ) : (
            profile.favorites.map((m) => <MovieCard key={m._id} movie={m} />)
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {(historyData?.history || []).length === 0 ? (
            <p className="text-slate-500 text-sm col-span-full">No watch history yet.</p>
          ) : (
            historyData.history
              .filter((h) => h.movie)
              .map((h) => <MovieCard key={h._id} movie={h.movie} />)
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-3">
          {(reviewsData?.reviews || []).length === 0 ? (
            <p className="text-slate-500 text-sm">You haven&apos;t submitted any reviews yet.</p>
          ) : (
            reviewsData.reviews.map((r) => (
              <div key={r._id} className="bg-white border border-slate-200 rounded-lg p-4">
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-900">{r.movie?.title || "Movie"}</span>
                  <span className="text-xs uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {r.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{r.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "security" && (
        <form onSubmit={handleChangePassword} className="bg-white border border-slate-200 rounded-xl p-6 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (8+ chars)"
            className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm outline-none"
          />
          <button type="submit" className="btn-primary px-5 py-2.5 rounded-md text-sm font-semibold">
            Update Password
          </button>
        </form>
      )}
    </div>
  );
}
