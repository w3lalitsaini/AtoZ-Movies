# AtoZ Movies — Frontend Performance & Bundle Notes

## Optimizations Applied
1. **Route-Level Code Splitting (`src/routes/AppRoutes.jsx`):** All pages are lazy-loaded via `React.lazy()` + `Suspense`.
2. **Modular Admin Tabs (`src/components/admin/*`):** Extracted 6 tab components from `AdminDashboardPage.jsx` so inactive tabs do not mount or trigger React Query fetches.
3. **Debounced Search (`src/pages/movies/MoviesPage.jsx`):** 300ms debounce prevents per-keystroke `/movies` requests.
4. **Dependency Pruning:** Removed unused `framer-motion`, `react-hook-form`, `@hookform/resolvers`, and `zod` packages from `package.json`.
5. **Pre-Paint Theme Script (`index.html`):** Eliminates dark/light mode flash without extra runtime dependencies.
6. **Lazy-Loaded Images:** Poster and media library images use `loading="lazy"` with fixed aspect ratios (`aspect-[2/3]`) to prevent layout shifts.
