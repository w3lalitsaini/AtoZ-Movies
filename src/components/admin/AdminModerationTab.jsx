import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import api from "../../services/api";

export default function AdminModerationTab() {
  const queryClient = useQueryClient();

  const { data: modData } = useQuery({
    queryKey: ["admin-reviews"],
    queryFn: async () => (await api.get("/admin/reviews")).data,
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
        Reviews &amp; Comments Moderation
      </h1>
      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase text-slate-500">Movie Reviews</h2>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {(modData?.reviews || []).map((r) => (
            <div key={r._id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {r.movie?.title} — {r.user?.name} ({r.rating}/10) [{r.status}]
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{r.content}</p>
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

      <div className="space-y-2">
        <h2 className="text-xs font-bold uppercase text-slate-500">Blog Comments</h2>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {(modData?.comments || []).map((c) => (
            <div key={c._id} className="p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {c.blog?.title} — {c.user?.name} [{c.isApproved ? "approved" : "pending"}]
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{c.content}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await api.patch(`/admin/comments/${c._id}`, { isApproved: true });
                    queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
                  }}
                  className="p-1.5 rounded bg-emerald-50 text-emerald-700"
                >
                  <Check size={14} />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await api.patch(`/admin/comments/${c._id}`, { isApproved: false });
                    queryClient.invalidateQueries({ queryKey: ["admin-reviews"] });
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
  );
}
