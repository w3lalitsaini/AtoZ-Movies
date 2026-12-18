import { create } from "zustand";
import api, { setOnAuthFailure } from "../services/api";

export const useAuthStore = create((set) => ({
  user: null,
  loading: true,
  setUser: (user) => set({ user, loading: false }),
  fetchMe: async () => {
    try {
      const { data } = await api.get("/auth/me");
      set({ user: data.user || null, loading: false });
    } catch {
      set({ user: null, loading: false });
    }
  },
  logout: async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      set({ user: null, loading: false });
    }
  },
}));

setOnAuthFailure(() => {
  useAuthStore.setState({ user: null, loading: false });
});
