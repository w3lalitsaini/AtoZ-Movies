# AtoZ Movies — Complete Frontend Audit

**Branch:** `feat/p0-audit-and-stabilization`  
**Starting Commit:** `420ec230068715b2971a9f8cba524534917d7851`

## Summary of Findings
- **Critical:** 1 (`FE-001`)
- **High:** 3 (`FE-002`, `FE-003`, `FE-004`)
- **Medium:** 6 (`FE-005`–`FE-010`)
- **Low:** 2 (`FE-011`, `FE-012`)
- **Total:** 12 issues

---

## Detailed Findings

### FE-001 — Concurrent 401 Refresh Race Condition & Missing Timeout
- **Severity:** Critical
- **Affected File:** `src/services/api.js`
- **Root Cause:** When `isRefreshing` is `true`, subsequent `401` responses bypass the refresh block and immediately reject without queuing behind the in-flight `/auth/refresh` call. `axios.create` also lacks a request `timeout` and fails to clear `useAuthStore` on definitive refresh failure.
- **Expected Behavior:** Single-flight refresh with a subscriber queue; definitive refresh failure clears client auth state; requests have a 15s timeout.
- **Verification Test:** Unit test in `tests/frontend.test.jsx` simulating concurrent `401` responses verifying `/auth/refresh` is called once and all queued requests retry.

### FE-002 — Lost Redirect Destination & Un-trimmed Email on Login
- **Severity:** High
- **Affected Files:** `src/components/common/ProtectedRoute.jsx`, `src/pages/auth/LoginPage.jsx`
- **Root Cause:** `ProtectedRoute` passes `location.pathname` without `location.search`, and `LoginPage` ignores `location.state?.from`, always navigating to `"/"`. `LoginPage` also sends raw untrimmed `email`.
- **Expected Behavior:** Preserve `pathname + search`, trim `email`, and redirect back to `from` after login.
- **Verification Test:** Unit test verifying `ProtectedRoute` and `LoginPage` redirect handling.

### FE-003 — Broken `/categories/:slug`, Dropped URL Params, Un-debounced Search & Missing Error State
- **Severity:** High
- **Affected File:** `src/pages/movies/MoviesPage.jsx`
- **Root Cause:** `/categories/:slug` renders `MoviesPage`, which ignores `useParams().slug`. `trending`, `topRated`, and `featured` params linked from `Footer.jsx` are not forwarded to `/movies`. Search input fires on every keystroke without debouncing, `language` has no filter dropdown, and `isError` renders `"No matching movies found"` instead of an error state.
- **Expected Behavior:** Support `:slug`, forward `trending`/`topRated`/`featured`, debounce search input, expose language filter, and render error/retry UI.
- **Verification Test:** Unit & E2E tests for `/movies` filters, search, and error state.

### FE-004 — Unhandled Promise Rejection on Password Reset Resend
- **Severity:** High
- **Affected File:** `src/pages/auth/ResetPasswordPage.jsx`
- **Root Cause:** Resend button `onClick` awaits `sendCode()` without `try/catch`, causing unhandled rejections on 429 rate limits or network failures. Missing password visibility toggle.
- **Expected Behavior:** Catch errors, display `toast.error`, and provide password visibility toggle.
- **Verification Test:** Unit test for `ResetPasswordPage` resend error handling.

### FE-005 — Stale Watchlist/Favorite Cache & Missing Review Rating Bounds
- **Severity:** Medium
- **Affected File:** `src/pages/movies/MovieDetailPage.jsx`
- **Root Cause:** `handleToggle` does not invalidate `["user-profile"]` or display saved state; `isError` lacks retry UI.
- **Expected Behavior:** Invalidate `["user-profile"]` on toggle, validate rating bounds (`1..10`), and render clear error/retry UI.
- **Verification Test:** Unit test for `MovieDetailPage` error/toggle behavior.

### FE-006 — Invalid Profile Tab Fallback & Missing Error State
- **Severity:** Medium
- **Affected File:** `src/pages/profile/ProfilePage.jsx`
- **Root Cause:** Unknown `?tab=` values render blank tab content; missing `isError` state; loading skeleton lacks `dark:` styling.
- **Expected Behavior:** Fall back to `"profile"` for invalid tab params, show error/retry UI, and support dark mode consistently.
- **Verification Test:** Unit test for invalid `?tab=` fallback.

### FE-007 — Theme Flash on Load & System Preference Ignored
- **Severity:** Medium
- **Affected Files:** `index.html`, `src/store/themeStore.js`
- **Root Cause:** `index.html` lacks a pre-paint theme script and sets `<meta name="color-scheme" content="light" />`; `themeStore.js` ignores `prefers-color-scheme` for first-time visitors.
- **Expected Behavior:** Apply saved or system preference before React mounts; update `color-scheme` meta to `light dark`.
- **Verification Test:** Unit test for `useThemeStore` persistence and toggle.

### FE-008 — Incomplete Dark Mode Contrast Across Pages
- **Severity:** Medium
- **Affected Files:** `src/pages/auth/*.jsx`, `src/components/forms/PasswordStrengthMeter.jsx`, `src/pages/blog/BlogListPage.jsx`, `src/pages/blog/BlogDetailPage.jsx`, `src/pages/movies/MoviesPage.jsx`
- **Root Cause:** Hardcoded light classes (`bg-white`, `bg-slate-50`, `text-slate-900`) without `dark:` counterparts.
- **Expected Behavior:** Every surface, input, card, skeleton, and empty state supports both light and dark modes with readable contrast.
- **Verification Test:** Playwright E2E dark mode toggle check.

### FE-009 — Mobile Drawer Accessibility & Scroll Locking
- **Severity:** Medium
- **Affected File:** `src/components/layout/Navbar.jsx`
- **Root Cause:** Mobile drawer lacks Escape key handler, outside-click close, and body scroll lock; user menu button lacks `aria-expanded`.
- **Expected Behavior:** Pressing Escape or clicking outside closes menus; open mobile drawer locks body scroll.
- **Verification Test:** Playwright E2E mobile navigation test.

### FE-010 — Missing Error Boundary & Service Worker Update Notification
- **Severity:** Medium
- **Affected Files:** `src/main.jsx`, `public/sw.js`
- **Root Cause:** Uncaught render errors crash the tree without a fallback UI; SW updates do not notify or refresh cleanly.
- **Expected Behavior:** Wrap `<AppRoutes />` in an `ErrorBoundary`; detect waiting SW updates and offer one-click refresh via `SKIP_WAITING`.
- **Verification Test:** Unit test for `ErrorBoundary` fallback UI.

### FE-011 — ESLint Fast-Refresh Warning in `PasswordStrengthMeter.jsx`
- **Severity:** Low
- **Affected File:** `src/components/forms/PasswordStrengthMeter.jsx`
- **Root Cause:** Exports `evaluatePasswordStrength` helper alongside React component.
- **Expected Behavior:** Extract `evaluatePasswordStrength` into `src/utils/password.js` (re-export only if needed or update imports) for 0 ESLint warnings.
- **Verification Test:** `npm run lint` reports 0 errors and 0 warnings.

### FE-012 — Admin Confirmation Prompts & Media Upload Validation
- **Severity:** Low
- **Affected Files:** `src/components/admin/AdminUsersTab.jsx`, `src/components/admin/AdminMediaTab.jsx`, `src/pages/admin/AdminDashboardPage.jsx`
- **Root Cause:** Ban/unban and media delete trigger immediately without confirmation; `AdminMediaTab` lacks client-side size/MIME pre-check and upload progress.
- **Expected Behavior:** Confirm destructive/sensitive actions, validate image type & 5 MB limit before upload, show upload progress and empty/error states.
- **Verification Test:** Unit tests for admin tab rendering and actions.
