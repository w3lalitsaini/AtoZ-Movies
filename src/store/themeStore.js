import { create } from "zustand";

function applyTheme(theme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  }
}

const initialTheme =
  typeof window !== "undefined"
    ? localStorage.getItem("atoz-theme") || "light"
    : "light";

applyTheme(initialTheme);

export const useThemeStore = create((set) => ({
  theme: initialTheme,
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        localStorage.setItem("atoz-theme", next);
      }
      applyTheme(next);
      return { theme: next };
    }),
  setTheme: (theme) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("atoz-theme", theme);
    }
    applyTheme(theme);
    set({ theme });
  },
}));
