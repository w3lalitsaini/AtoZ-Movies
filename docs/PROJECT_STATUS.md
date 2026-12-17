# AtoZ Movies — Project Status & Database Compatibility

## 1. Repository Split
- **Frontend (`w3lalitsaini/AtoZ-Movies`, branch `migration/mern-rebuild`):** Standalone React 19 + Vite + Tailwind CSS v4 (Light Mode Only). Original Next.js `main` branch preserved at `c6445d7228af621470bf23360137520521931e19`, and pre-cleanup state preserved on `backup/pre-mern-cleanup`.
- **Backend (`w3lalitsaini/AtoZ-Movies-Backend`, branch `main`):** Standalone Node.js + Express + Mongoose REST API (`/api/v1`).

## 2. Database Compatibility Report
All 12 core MongoDB collections from the Next.js application are preserved in `AtoZ-Movies-Backend` with identical collection names, field names, ObjectId references, and indexes:
- `users`, `movies`, `categories`, `blogs`, `blogcomments`, `reviews`, `newsletters`, `otps`, `media`, `sitesettings`, `auditlogs`, `watchhistories`.
- Unused legacy AI-agent collections (`agentmemories`, `agentusages`, `experiments`, `knowledges`, `revenues`) are omitted from Express models without dropping any production data.
