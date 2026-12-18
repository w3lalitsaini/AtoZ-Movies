import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Calendar, User, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import { useDocumentMeta } from "../../utils/seo";

export default function BlogDetailPage() {
  const { slug } = useParams();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["blog", slug],
    queryFn: async () => (await api.get(`/blogs/${slug}`)).data,
  });

  const post = data?.post;
  const related = data?.related || [];

  useDocumentMeta({
    title: post ? post.metaTitle || `${post.title} — AtoZ Movies` : "Blog — AtoZ Movies",
    description: post?.metaDescription || post?.excerpt,
    canonicalPath: `/blog/${slug}`,
    ogImage: post?.featuredImage,
    ogType: "article",
    jsonLd: post
      ? {
          "@context": "https://schema.org",
          "@type": "Article",
          headline: post.title,
          description: post.excerpt,
          image: post.featuredImage || undefined,
          datePublished: post.createdAt,
          author: post.author?.name
            ? { "@type": "Person", name: post.author.name }
            : undefined,
        }
      : null,
  });

  const { data: commentsData } = useQuery({
    queryKey: ["blog-comments", post?._id],
    enabled: Boolean(post?._id),
    queryFn: async () => (await api.get(`/comments/blog/${post._id}`)).data,
  });

  const handleComment = async (e) => {
    e.preventDefault();
    if (!user) {
      toast.error("Please sign in to comment");
      return;
    }
    setSubmitting(true);
    try {
      const { data: res } = await api.post("/comments/blog", {
        blogId: post._id,
        content: commentText,
      });
      toast.success(res.message || "Comment submitted!");
      setCommentText("");
      queryClient.invalidateQueries({ queryKey: ["blog-comments", post._id] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to post comment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (id) => {
    try {
      await api.delete(`/comments/blog/${id}`);
      toast.success("Comment deleted");
      queryClient.invalidateQueries({ queryKey: ["blog-comments", post._id] });
    } catch {
      toast.error("Failed to delete comment");
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Article Not Found</h1>
        <Link to="/blog" className="mt-4 inline-block text-red-600 font-semibold">
          ← Back to Blog
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 shadow-xs">
        <span className="text-xs font-bold uppercase text-red-600">
          {post.category}
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-2">
          {post.title}
        </h1>
        <div className="mt-3 flex items-center gap-4 text-xs text-slate-500 pb-6 border-b border-slate-100">
          <span className="inline-flex items-center gap-1">
            <User size={13} /> {post.author?.name || "AtoZ Editorial"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar size={13} /> {new Date(post.createdAt).toLocaleDateString()}
          </span>
        </div>

        {post.featuredImage && (
          <img
            src={post.featuredImage}
            alt={post.title}
            className="w-full max-h-96 object-cover rounded-lg my-6"
          />
        )}

        <div className="prose prose-slate max-w-none text-slate-700 leading-relaxed whitespace-pre-line">
          {post.content}
        </div>
      </article>

      {/* Comments */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <h2 className="font-display text-xl font-bold uppercase text-slate-900">
          Comments ({commentsData?.comments?.length || 0})
        </h2>
        <form onSubmit={handleComment} className="space-y-3">
          <textarea
            rows={3}
            required
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={user ? "Write a comment..." : "Sign in to comment..."}
            className="w-full bg-slate-50 border border-slate-200 rounded-md px-3 py-2 text-sm outline-none focus:border-red-500"
          />
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary px-5 py-2 rounded-md text-xs font-semibold uppercase"
          >
            {submitting ? "Posting..." : "Post Comment"}
          </button>
        </form>

        <div className="space-y-3">
          {(commentsData?.comments || []).map((c) => (
            <div key={c._id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-900">
                  {c.user?.name || "Member"}
                </span>
                {user && c.user?._id === user.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteComment(c._id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
              <p className="text-sm text-slate-700 mt-1">{c.content}</p>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-bold uppercase text-slate-900 mb-4">
            Related Articles
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {related.map((r) => (
              <Link
                key={r._id}
                to={`/blog/${r.slug}`}
                className="bg-white border border-slate-200 rounded-lg p-4 hover:border-red-300"
              >
                <p className="text-xs font-bold uppercase text-red-600">{r.category}</p>
                <p className="text-sm font-semibold text-slate-900 mt-1 line-clamp-2">
                  {r.title}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
