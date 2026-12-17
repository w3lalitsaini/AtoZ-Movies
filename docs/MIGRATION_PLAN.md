# MERN Migration Plan — AtoZ Movies

## Branch Strategy
- `main` remains untouched at `c6445d7228af621470bf23360137520521931e19`.
- All MERN rebuild work runs on `migration/mern-rebuild`.

## Phased Execution
1. **Phase 1 (Complete):** Repository audit, schema compatibility mapping, and architecture design (`docs/AUDIT.md`, `docs/MIGRATION_PLAN.md`, `docs/ARCHITECTURE.md`).
2. **Phase 2:** Scaffold `backend/` (Express + ESM/JS + Mongoose + Zod + Helmet + CORS + Rate Limit + Cloudinary + Brevo/Nodemailer) and `frontend/` (React + Vite + Tailwind CSS v4 Light Mode + React Router + TanStack Query + Axios + Zustand + React Hook Form + Zod + Framer Motion + Lucide React + React Hot Toast).
3. **Phase 3:** Implement Express v1 REST API (`/api/v1/auth`, `/users`, `/movies`, `/genres`, `/blogs`, `/comments`, `/newsletter`, `/admin`, `/uploads`) preserving existing MongoDB collection schemas.
4. **Phase 4:** Implement Light-Mode-Only React + Vite frontend with all public, auth, profile, and admin pages.
5. **Phase 5:** Integrate frontend Axios/TanStack Query services with Express `/api/v1/*` endpoints.
6. **Phase 6:** Verify database compatibility & non-destructive migration notes (`docs/DATABASE.md`, `docs/API.md`, `docs/MIGRATION.md`).
7. **Phase 7:** Run backend tests (`vitest`), frontend production build (`vite build`), and lint checks.
8. **Phase 8:** Clean up and document setup, deployment, and verification in `README.md` and `docs/`.
