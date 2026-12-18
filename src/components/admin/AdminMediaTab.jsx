import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";

export default function AdminMediaTab() {
  const queryClient = useQueryClient();

  const { data: mediaData } = useQuery({
    queryKey: ["admin-media"],
    queryFn: async () => (await api.get("/uploads")).data,
  });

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

  return (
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
                    try {
                      await api.delete(`/uploads/${m._id}`);
                      queryClient.invalidateQueries({
                        queryKey: ["admin-media"],
                      });
                    } catch (err) {
                      toast.error(
                        err.response?.data?.error || "Failed to delete media"
                      );
                    }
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
  );
}
