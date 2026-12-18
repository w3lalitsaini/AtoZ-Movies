import { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  User,
  Heart,
  Bookmark,
  MessageSquare,
  Key,
  LogOut,
  History,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import MovieCard from "../../components/movie/MovieCard";
import PasswordStrengthMeter from "../../components/forms/PasswordStrengthMeter";
import { evaluatePasswordStrength } from "../../utils/password";
import { useDocumentMeta } from "../../utils/seo";

const VALID_TABS = new Set([
  "profile",
  "watchlist",
  "favorites",
  "history",
  "reviews",
  "security",
]);

export default function ProfilePage() {
  useDocumentMeta({ title: "My Profile — AtoZ Movies", noIndex: true });
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") || "profile";
  const tab = VALID_TABS.has(rawTab) ? rawTab : "profile";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { logout, setUser } = useAuthStore();

  const { data, isLoading, isError, refetch } = useQuery({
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
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const displayName = name ?? profile?.name ?? "";
  const displayBio = bio ?? profile?.bio ?? "";
  const strength = evaluatePasswordStrength(newPassword);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) return toast.error("Name is required");
    setSavingProfile(true);
    try {
      const { data: res } = await api.put("/users/profile", {
        name: displayName.trim(),
        bio: displayBio,
      });
      setUser(res.user);
      setName(null);
      setBio(null);
      queryClient.invalidateQueries({ queryKey: ["user-profile"] });
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Update failed"));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!strength.isValid) {
      return toast.error("Please choose a stronger new password");
    }
    setSavingPassword(true);
    try {
      await api.put("/users/password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated!");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Password update failed"));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <AlertTriangle size={28} className="mx-auto text-red-500 mb-3" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Unable to load your profile
        </h1>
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
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 rounded-md transition-colors"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Profile sections">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSearchParams({ tab: t.id })}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold border transition-colors ${
                active
                  ? "bg-red-600 text-white border-red-600"
                  : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Icon size={15} /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-xl space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Edit Profile</h2>
          <div>
            <label
              htmlFor="profile-name"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-red-500"
            />
          </div>
          <div>
            <label
              htmlFor="profile-bio"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
            >
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              value={displayBio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-red-500"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="btn-primary px-5 py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
          >
            {savingProfile ? "Saving..." : "Save Changes"}
          </button>
        </form>
      )}

      {tab === "watchlist" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {(profile?.watchlist || []).length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <p className="text-slate-500 dark:text-slate-400 text-sm">Your watchlist is empty.</p>
              <Link to="/movies" className="mt-2 inline-block text-xs font-semibold text-red-600 hover:underline">
                Explore movies to add →
              </Link>
            </div>
          ) : (
            profile.watchlist.map((m) => <MovieCard key={m._id} movie={m} />)
          )}
        </div>
      )}

      {tab === "favorites" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {(profile?.favorites || []).length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <p className="text-slate-500 dark:text-slate-400 text-sm">No favorite movies saved yet.</p>
              <Link to="/movies" className="mt-2 inline-block text-xs font-semibold text-red-600 hover:underline">
                Browse catalog →
              </Link>
            </div>
          ) : (
            profile.favorites.map((m) => <MovieCard key={m._id} movie={m} />)
          )}
        </div>
      )}

      {tab === "history" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {(historyData?.history || []).length === 0 ? (
            <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <p className="text-slate-500 dark:text-slate-400 text-sm">No watch history yet.</p>
            </div>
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
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                You haven&apos;t submitted any reviews yet.
              </p>
            </div>
          ) : (
            reviewsData.reviews.map((r) => (
              <div
                key={r._id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4"
              >
                <div className="flex justify-between text-sm">
                  <span className="font-bold text-slate-900 dark:text-white">
                    {r.movie?.title || "Movie"}
                  </span>
                  <span className="text-xs uppercase font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {r.status}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">{r.content}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "security" && (
        <form
          onSubmit={handleChangePassword}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-xl space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Change Password</h2>
          <input
            type="password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current password"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-red-500"
          />
          <div>
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (8+ chars)"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:border-red-500"
            />
            <PasswordStrengthMeter password={newPassword} />
          </div>
          <button
            type="submit"
            disabled={savingPassword || (newPassword.length > 0 && !strength.isValid)}
            className="btn-primary px-5 py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
          >
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}
