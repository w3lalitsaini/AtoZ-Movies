import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2, Edit3 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

const EMPTY_BLOG_FORM = {
  title: "",
  excerpt: "",
  content: "",
  featuredImage: "",
  category: "news",
  status: "published",
};

export default function AdminBlogsTab() {
  const queryClient = useQueryClient();
  const [editingBlogId, setEditingBlogId] = useState(null);
  const [blogForm, setBlogForm] = useState(EMPTY_BLOG_FORM);

  const { data: blogsData } = useQuery({
    queryKey: ["admin-blogs"],
    queryFn: async () => (await api.get("/admin/blogs")).data,
  });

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

  return (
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
          onChange={(e) => setBlogForm((p) => ({ ...p, title: e.target.value }))}
          placeholder="Article title"
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={blogForm.featuredImage}
            onChange={(e) =>
              setBlogForm((p) => ({ ...p, featuredImage: e.target.value }))
            }
            placeholder="Cover image URL"
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          />
          <select
            value={blogForm.category}
            onChange={(e) => setBlogForm((p) => ({ ...p, category: e.target.value }))}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
          >
            <option value="news">News</option>
            <option value="reviews">Reviews</option>
            <option value="lists">Top Lists</option>
            <option value="guides">Guides</option>
          </select>
          <select
            value={blogForm.status}
            onChange={(e) => setBlogForm((p) => ({ ...p, status: e.target.value }))}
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
          onChange={(e) => setBlogForm((p) => ({ ...p, excerpt: e.target.value }))}
          placeholder="Short excerpt"
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />
        <textarea
          rows={4}
          required
          value={blogForm.content}
          onChange={(e) => setBlogForm((p) => ({ ...p, content: e.target.value }))}
          placeholder="Full article content..."
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />
        <div className="flex gap-2">
          <button type="submit" className="btn-primary px-5 py-2 rounded text-sm font-semibold">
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
          <div key={b._id} className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-sm text-slate-900 dark:text-white">{b.title}</p>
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
  );
}
