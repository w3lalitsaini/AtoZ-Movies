import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Calendar, User } from "lucide-react";
import api from "../../services/api";
import { useDocumentMeta } from "../../utils/seo";

export default function BlogListPage() {
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  useDocumentMeta({
    title: "Movie News, Reviews & Lists — AtoZ Movies Blog",
    description: "Editorial movie reviews, box office updates, and curated watch lists.",
    canonicalPath: "/blog",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["blogs", category, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), limit: "9" });
      if (category) params.set("category", category);
      return (await api.get(`/blogs?${params.toString()}`)).data;
    },
  });

  const posts = data?.posts || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold uppercase text-slate-900 dark:text-white">
            Editorial &amp; Movie Blog
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Reviews, streaming guides &amp; cinema news
          </p>
        </div>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md px-3 py-2 text-sm text-slate-800 dark:text-slate-100"
        >
          <option value="">All Categories</option>
          <option value="reviews">Reviews</option>
          <option value="news">News</option>
          <option value="lists">Top Lists</option>
          <option value="guides">Guides</option>
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-72 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center text-slate-500 dark:text-slate-400">
          No published articles yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.map((post) => (
            <Link
              key={post._id}
              to={`/blog/${post.slug}`}
              className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-red-300 dark:hover:border-red-500 rounded-xl overflow-hidden shadow-xs hover:shadow-md transition-all"
            >
              <div className="h-48 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {post.featuredImage && (
                  <img
                    src={post.featuredImage}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                )}
              </div>
              <div className="p-5">
                <span className="text-[11px] font-bold uppercase text-red-600">
                  {post.category}
                </span>
                <h2 className="text-lg font-bold text-slate-900 group-hover:text-red-600 mt-1 line-clamp-2">
                  {post.title}
                </h2>
                <p className="text-sm text-slate-600 mt-2 line-clamp-2">
                  {post.excerpt}
                </p>
                <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <User size={12} /> {post.author?.name || "Editorial"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} />{" "}
                    {new Date(post.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-8 flex justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-md text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-4 py-2 bg-white border border-slate-200 rounded-md text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
