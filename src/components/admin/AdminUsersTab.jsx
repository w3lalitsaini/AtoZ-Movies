import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../services/api";
import { useAuthStore } from "../../store/authStore";

export default function AdminUsersTab() {
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const { data: usersData, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => (await api.get("/admin/users")).data,
  });

  const users = usersData?.users || [];

  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
        Users &amp; Roles Management
      </h1>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {isLoading ? (
          <p className="p-6 text-sm text-slate-500 dark:text-slate-400">Loading users...</p>
        ) : users.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 dark:text-slate-400">No users found.</p>
        ) : (
          users.map((u) => {
            const isSelf = currentUser?._id === u._id || currentUser?.email === u.email;
            return (
              <div
                key={u._id}
                className="p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {u.name} {isSelf && <span className="text-xs text-red-600">(You)</span>}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {u.email} • {u.isBanned ? "Banned" : "Active"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Role for ${u.name}`}
                    disabled={isSelf}
                    value={u.role}
                    onChange={async (e) => {
                      const nextRole = e.target.value;
                      if (!window.confirm(`Change ${u.name}'s role to ${nextRole}?`)) return;
                      try {
                        await api.patch(`/admin/users/${u._id}`, {
                          role: nextRole,
                        });
                        queryClient.invalidateQueries({
                          queryKey: ["admin-users"],
                        });
                        toast.success("Role updated");
                      } catch (err) {
                        toast.error(
                          getApiErrorMessage(err, "Role update failed")
                        );
                      }
                    }}
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs disabled:opacity-50"
                  >
                    <option value="user">user</option>
                    <option value="moderator">moderator</option>
                    <option value="admin">admin</option>
                  </select>
                  <button
                    type="button"
                    disabled={isSelf}
                    onClick={async () => {
                      const action = u.isBanned ? "unban" : "ban";
                      if (!window.confirm(`Are you sure you want to ${action} ${u.name}?`)) return;
                      try {
                        await api.patch(`/admin/users/${u._id}`, {
                          isBanned: !u.isBanned,
                        });
                        queryClient.invalidateQueries({
                          queryKey: ["admin-users"],
                        });
                        toast.success(`User ${action}ned`);
                      } catch (err) {
                        toast.error(
                          getApiErrorMessage(err, "Status update failed")
                        );
                      }
                    }}
                    className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-600 disabled:opacity-50"
                  >
                    {u.isBanned ? "Unban" : "Ban"}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
