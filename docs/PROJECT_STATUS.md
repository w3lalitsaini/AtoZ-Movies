# AtoZ Movies — Project Status & Database Compatibility

## 1. Repository Architecture
- **Frontend (`w3lalitsaini/AtoZ-Movies`, branch `main`):** Standalone React 19 + Vite + Tailwind CSS v4 application at the repository root.
- **Backend (`w3lalitsaini/AtoZ-Movies-Backend`, branch `main`):** Standalone Node.js + Express + Mongoose REST API (`/api/v1`).

## 2. Database Compatibility Report
All 12 core MongoDB collections from the original application are preserved in `AtoZ-Movies-Backend` with identical collection names, field names, ObjectId references, and indexes:
- `users`, `movies`, `categories`, `blogs`, `blogcomments`, `reviews`, `newsletters`, `otps`, `media`, `sitesettings`, `auditlogs`, `watchhistories`.
- Unused legacy AI-agent collections (`agentmemories`, `agentusages`, `experiments`, `knowledges`, `revenues`) are omitted from Express models without dropping any production data.
