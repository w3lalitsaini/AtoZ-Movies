# AtoZ Movies — Frontend Improvements

## Summary of Fixes & Enhancements
1. **Single-Flight Auth Refresh & Error Helper (`src/services/api.js`, `src/store/authStore.js`):**
   - Added a 15-second request timeout, queued concurrent `401` requests behind a single `/auth/refresh` call, and cleared client auth state on definitive refresh failure.
   - Added `getApiErrorMessage()` for consistent network, timeout, and API error messages.
2. **Auth Flow & Redirect Preservation (`src/components/common/ProtectedRoute.jsx`, `src/pages/auth/*.jsx`):**
   - Preserved `pathname + search` in `ProtectedRoute` and honored `location.state.from` in `LoginPage`.
   - Normalized/trimmed emails, added `try/catch` + loading state to `ResetPasswordPage` resend button, added password visibility toggles with `aria-label`, and extracted `evaluatePasswordStrength` into `src/utils/password.js` (resolving ESLint fast-refresh warning).
3. **Movie Discovery & Detail UX (`src/pages/movies/MoviesPage.jsx`, `MovieDetailPage.jsx`):**
   - Fixed `/categories/:slug`, forwarded `trending`, `topRated`, and `featured` params, added 300ms debounced search, added `language` filter dropdown, and added `isError` retry UI.
   - Invalidated `["user-profile"]` on watchlist/favorite toggles and validated rating bounds (`1..10`) on review submission.
4. **Profile & Admin Hardening (`ProfilePage.jsx`, `AdminUsersTab.jsx`, `AdminMediaTab.jsx`):**
   - Added invalid `?tab=` fallback, `isError` retry UI, and password strength validation in `ProfilePage`.
   - Added confirmation dialogs for role/ban and media delete actions, self-modification guard for current admin, and client-side MIME + 5 MB validation in `AdminMediaTab`.
5. **Dark Mode, Accessibility, ErrorBoundary & PWA (`index.html`, `themeStore.js`, `Navbar.jsx`, `ErrorBoundary.jsx`, `main.jsx`):**
   - Added pre-paint theme script in `index.html`, `prefers-color-scheme` fallback in `themeStore.js`, Escape/scroll-lock in `Navbar.jsx`, `ErrorBoundary`, and interactive SW update prompt in `main.jsx`.
