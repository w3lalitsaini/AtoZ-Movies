# Deployment Guide — AtoZ Movies

## 1. Frontend Deployment (Vercel)
- **Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies`
- **Branch:** `main`
- **Root Directory:** `.` (repository root)
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Required Env Vars:**
  - `VITE_API_BASE_URL` = `https://<backend-domain>/api/v1`
  - `VITE_SITE_URL` = `https://<frontend-domain>`
- **SPA Routing:** Configured in `vercel.json` to rewrite all non-asset routes to `/index.html`.

## 2. Backend Deployment (Render)
- **Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies-Backend`
- **Branch:** `main`
- **Root Directory:** `.` (repository root)
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/v1/health/live` (liveness) or `/api/v1/health` (readiness, returns `503` if MongoDB is disconnected).

## 3. Cross-Origin Cookie & CSRF Checklist
- `FRONTEND_URL` on Render must match the exact Vercel origin (e.g. `https://atoz-movies.vercel.app`).
- In production (`NODE_ENV=production`), auth cookies use `httpOnly: true`, `secure: true`, and `sameSite: "none"` for cross-origin Vercel ↔ Render requests.
- `vercel.json` or frontend API calls send `withCredentials: true`.
