import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "../../services/api";

export default function AdminSettingsTab() {
  const queryClient = useQueryClient();
  const [settingsDraft, setSettingsDraft] = useState(null);

  const { data: settingsData } = useQuery({
    queryKey: ["admin-settings"],
    queryFn: async () => (await api.get("/admin/settings")).data,
  });

  const currentSettings = settingsDraft || settingsData?.settings || {};

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      await api.put("/admin/settings", {
        siteName: currentSettings.siteName,
        tagline: currentSettings.tagline,
        contactEmail: currentSettings.contactEmail,
        featureFlags: currentSettings.featureFlags,
      });
      toast.success("Site settings saved!");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to save settings");
    }
  };

  return (
    <form
      onSubmit={handleSaveSettings}
      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 max-w-xl space-y-4"
    >
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
        Site Settings
      </h1>
      <div>
        <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
          Site Name
        </label>
        <input
          type="text"
          value={currentSettings.siteName || ""}
          onChange={(e) =>
            setSettingsDraft({
              ...currentSettings,
              siteName: e.target.value,
            })
          }
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
          Tagline
        </label>
        <input
          type="text"
          value={currentSettings.tagline || ""}
          onChange={(e) =>
            setSettingsDraft({
              ...currentSettings,
              tagline: e.target.value,
            })
          }
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold uppercase text-slate-500 mb-1">
          Contact Email
        </label>
        <input
          type="email"
          value={currentSettings.contactEmail || ""}
          onChange={(e) =>
            setSettingsDraft({
              ...currentSettings,
              contactEmail: e.target.value,
            })
          }
          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-3 py-2 text-sm"
        />
      </div>
      <label className="inline-flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={Boolean(currentSettings.featureFlags?.maintenanceMode)}
          onChange={(e) =>
            setSettingsDraft({
              ...currentSettings,
              featureFlags: {
                ...(currentSettings.featureFlags || {}),
                maintenanceMode: e.target.checked,
              },
            })
          }
        />
        Maintenance Mode
      </label>
      <div>
        <button
          type="submit"
          className="btn-primary px-5 py-2 rounded text-sm font-semibold"
        >
          Save Settings
        </button>
      </div>
    </form>
  );
}
