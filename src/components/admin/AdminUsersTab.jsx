import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api from "../../services/api";

export default function AdminUsersTab() {
  const queryClient = useQueryClient();

  const { data: usersData } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => (await api.get("/admin/users")).data,
  });

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
        Users &amp; Roles Management
      </h1>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {(usersData?.users || []).map((u) => (
          <div
            key={u._id}
            className="p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {u.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {u.email} • {u.isBanned ? "Banned" : "Active"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={u.role}
                onChange={async (e) => {
                  try {
                    await api.patch(`/admin/users/${u._id}`, {
                      role: e.target.value,
                    });
                    queryClient.invalidateQueries({
                      queryKey: ["admin-users"],
                    });
                    toast.success("Role updated");
                  } catch (err) {
                    toast.error(
                      err.response?.data?.error || "Role update failed"
                    );
                  }
                }}
                className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs"
              >
                <option value="user">user</option>
                <option value="moderator">moderator</option>
                <option value="admin">admin</option>
              </select>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await api.patch(`/admin/users/${u._id}`, {
                      isBanned: !u.isBanned,
                    });
                    queryClient.invalidateQueries({
                      queryKey: ["admin-users"],
                    });
                  } catch (err) {
                    toast.error(
                      err.response?.data?.error || "Status update failed"
                    );
                  }
                }}
                className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-red-50 hover:text-red-600"
              >
                {u.isBanned ? "Unban" : "Ban"}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
