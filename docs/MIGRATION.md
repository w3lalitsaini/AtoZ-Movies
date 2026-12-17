# MERN Migration & Deployment Guide

## 1. Local Development
1. **Backend (`backend/`):**
   - Copy `backend/.env.example` to `backend/.env` and configure `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL=http://localhost:5173`, `CLOUDINARY_*`, `BREVO_API_KEY`, `GEMINI_API_KEY`.
   - Run `cd backend && npm run dev` (starts on `http://localhost:5000`).
2. **Frontend (`frontend/`):**
   - Copy `frontend/.env.example` to `frontend/.env`.
   - Run `cd frontend && npm run dev` (starts on `http://localhost:5173` with `/api` proxy to `:5000`).

## 2. Production Notes
- `main` branch preserves the original Next.js app; `migration/mern-rebuild` holds the complete separated MERN architecture.
- Never drop or reset existing MongoDB collections; run `mongodump` before any production cutover.
- Set `NODE_ENV=production` and `CLIENT_URL=https://your-frontend-domain` on the Express backend so `secure: true, sameSite: "none"` cookies and CORS work cleanly across origins.
