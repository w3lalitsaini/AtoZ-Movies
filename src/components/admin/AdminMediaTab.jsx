import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../services/api";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export default function AdminMediaTab() {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { data: mediaData, isLoading } = useQuery({
    queryKey: ["admin-media"],
    queryFn: async () => (await api.get("/uploads")).data,
  });

  const media = mediaData?.media || [];

  const handleUploadMedia = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Only JPEG, PNG, WEBP, and AVIF images are allowed");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image must be 5 MB or smaller");
      return;
    }

    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      await api.post("/uploads", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success("Uploaded to Cloudinary!");
      queryClient.invalidateQueries({ queryKey: ["admin-media"] });
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
          Media Library (Cloudinary)
        </h1>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          JPEG, PNG, WEBP, AVIF • Max 5 MB
        </span>
      </div>

      <div className="flex items-center gap-3">
        <input
          type="file"
          aria-label="Upload image to Cloudinary"
          accept="image/jpeg,image/png,image/webp,image/avif"
          disabled={uploading}
          onChange={handleUploadMedia}
          className="block text-sm text-slate-600 dark:text-slate-300 disabled:opacity-50"
        />
        {uploading && (
          <span className="text-xs font-semibold text-red-600">Uploading...</span>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading media...</p>
      ) : media.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No media assets uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {media.map((m) => (
            <div
              key={m._id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
            >
              <img
                src={m.url}
                alt={m.name}
                loading="lazy"
                className="w-full h-32 object-cover"
              />
              <div className="p-2 flex justify-between items-center text-xs gap-1">
                <span className="truncate">{m.name}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    aria-label={`Copy URL for ${m.name}`}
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
                    aria-label={`Delete ${m.name}`}
                    onClick={async () => {
                      if (!window.confirm(`Delete "${m.name}" from Cloudinary?`)) return;
                      try {
                        await api.delete(`/uploads/${m._id}`);
                        queryClient.invalidateQueries({
                          queryKey: ["admin-media"],
                        });
                        toast.success("Media deleted");
                      } catch (err) {
                        toast.error(
                          getApiErrorMessage(err, "Failed to delete media")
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
      )}
    </div>
  );
}
