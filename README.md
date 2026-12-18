# AtoZ Movies — Frontend

Modern movie discovery frontend built with React 19, Vite, and Tailwind CSS v4 (supporting both Light and Dark themes).

## Overview

AtoZ Movies provides a responsive movie and editorial discovery interface powered by a separate Node.js + Express + MongoDB REST API (`/api/v1`).

## Features

- **Light & Dark Theme Support:** Clean light-mode default with user-selectable dark mode persisted via Zustand.
- **Discovery Home:** Backend-driven featured movie hero, Trending, Latest Uploads, Bollywood, Hollywood, South Hindi Dubbed, Top Rated, Genres, Editorial Blog, and Newsletter.
- **Advanced Search & Filtering:** Search by title/actor/director and filter by industry, genre, release year, and sort order with pagination.
- **Movie & Blog Detail Pages:** Trailers, authorized streaming/download links, cast, community reviews, related movies, and moderated blog comments.
- **Complete Auth Flow:** Registration with pre-OTP password strength meter, 6-digit OTP verification (`/auth/verify`), resend cooldown, login, and password reset.
- **User Profile & Admin Dashboard:** Profile editing, password change, watchlist, favorites, reviews, and modular Admin CMS (movies, Gemini metadata fill, blogs, categories, moderation, users, Cloudinary media, newsletter, settings).

## Tech Stack

- React 19 + Vite 6 (ES Modules)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router v7
- TanStack Query v5 + Axios (HTTP-only cookie auth + token refresh)
- Zustand
- Lucide React & React Hot Toast

## Local Setup

```bash
npm install
cp .env.example .env
npm run dev
```

The Vite dev server runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000` by default.

## Environment Configuration

See `.env.example`:

```env
VITE_API_BASE_URL=https://YOUR-BACKEND-DOMAIN/api/v1
VITE_SITE_URL=https://YOUR-FRONTEND-DOMAIN
```

> Never store database credentials or API secrets in `VITE_` variables.

## Build Instructions

```bash
npm run build
npm run preview
```

Production assets are output to `dist/`.

## Backend API Connection

- **Backend Repository:** `https://github.com/w3lalitsaini/AtoZ-Movies-Backend`
- Axios (`src/services/api.js`) sends `withCredentials: true` for HTTP-only JWT cookies and automatically retries `401` responses via `POST /api/v1/auth/refresh`.

## Vercel Deployment

1. Import `w3lalitsaini/AtoZ-Movies` in Vercel with **Root Directory** set to `.` (repository root) on branch `main`.
2. Framework Preset: **Vite**
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. Set Environment Variable `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com/api/v1`.
6. `vercel.json` is included for React Router SPA rewrites.
