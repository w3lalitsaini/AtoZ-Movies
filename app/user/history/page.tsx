"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { FiClock, FiTrash2, FiX } from "react-icons/fi";
import toast from "react-hot-toast";

interface HistoryEntry {
  _id: string;
  viewedAt: string;
  movie: {
    _id: string;
    title: string;
    slug: string;
    poster: string;
    releaseYear: number;
    rating: number;
    category: string;
  };
}

export default function WatchHistoryPage() {
  const { status } = useSession();
  const router = useRouter();
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/auth/login");
    if (status === "authenticated") {
      fetch("/api/users/history")
        .then((r) => r.json())
        .then((d) => {
          if (d.success) setHistory(d.history || []);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [status, router]);

  const handleRemove = async (movieId: string) => {
    try {
      const res = await fetch(`/api/users/history?movieId=${movieId}`, {
        method: "DELETE",
      });
      const d = await res.json();
      if (d.success) {
        setHistory((prev) => prev.filter((item) => item.movie._id !== movieId));
        toast.success("Removed from history");
      }
    } catch {
      toast.error("Failed to remove item");
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm("Clear your entire watch history?")) return;
    try {
      const res = await fetch("/api/users/history?clear=true", {
        method: "DELETE",
      });
      const d = await res.json();
      if (d.success) {
        setHistory([]);
        toast.success("Watch history cleared");
      }
    } catch {
      toast.error("Failed to clear history");
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="pt-[90px] min-h-screen flex items-center justify-center">
        <div className="w-10 h-10 border-2 border-[#e50914] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="pt-[90px] min-h-screen">
      <div className="max-w-[1400px] mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <h1 className="font-display font-bold text-3xl text-white uppercase tracking-widest flex items-center gap-3">
            <span className="w-1 h-8 bg-[#e50914] inline-block rounded-sm" />
            Recently Viewed
          </h1>
          {history.length > 0 && (
            <button
              onClick={handleClearAll}
              className="flex items-center gap-2 border border-[#333] hover:border-[#e50914] text-[#ccc] hover:text-[#e50914] text-xs font-bold uppercase tracking-wider px-4 py-2 rounded-sm transition-colors"
            >
              <FiTrash2 size={13} /> Clear History
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-12 text-center">
            <FiClock size={40} className="text-[#333] mx-auto mb-3" />
            <p className="text-[#888] mb-4">No recently viewed movies yet.</p>
            <Link
              href="/movies"
              className="btn-red inline-block text-white font-bold px-6 py-2.5 rounded-sm text-sm"
            >
              Browse Movies
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {history.map((entry) => (
              <div
                key={entry._id}
                className="relative group bg-[#111] border border-[#1a1a1a] rounded-sm overflow-hidden"
              >
                <button
                  onClick={() => handleRemove(entry.movie._id)}
                  title="Remove from history"
                  aria-label="Remove from history"
                  className="absolute top-2 right-2 z-10 w-7 h-7 bg-black/80 border border-[#333] rounded-full flex items-center justify-center text-[#ccc] hover:text-[#e50914] opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <FiX size={14} />
                </button>
                <Link href={`/movies/${entry.movie.slug}`} className="block">
                  <div className="relative h-60 bg-[#1a1a1a]">
                    {entry.movie.poster && (
                      <Image
                        src={entry.movie.poster}
                        alt={entry.movie.title}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="p-3">
                    <h3 className="text-white font-semibold text-sm line-clamp-1">
                      {entry.movie.title}
                    </h3>
                    <p className="text-[#666] text-xs mt-1">
                      Viewed {new Date(entry.viewedAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
