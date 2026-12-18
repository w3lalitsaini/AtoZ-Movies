# Environment Variables Reference

## Frontend (`AtoZ-Movies`)

| Variable | Required | Description | Example |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Yes | Base URL of the Express `/api/v1` backend | `https://atoz-movies-backend.onrender.com/api/v1` |
| `VITE_SITE_URL` | Optional | Canonical public URL for SEO tags | `https://atoz-movies.vercel.app` |

> Never put secrets, database URIs, or private API keys in `VITE_*` variables.

## Backend (`AtoZ-Movies-Backend`)

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No (default `5000`) | HTTP port for Express server |
| `NODE_ENV` | Yes (`production`) | Enables secure cookies and production error handling |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `JWT_SECRET` | Yes | Secret for signing short-lived access tokens |
| `JWT_REFRESH_SECRET` | Yes | Secret for signing refresh tokens |
| `CLIENT_URL` | Yes | Allowed CORS origin(s), comma-separated |
| `BREVO_API_KEY` | Yes (for email) | Brevo transactional email API key |
| `BREVO_SENDER_EMAIL` | Yes (for email) | Verified sender email address (falls back to `EMAIL_FROM` / `SMTP_FROM`) |
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASSWORD` | Optional | Nodemailer SMTP fallback (or `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`) |
| `CLOUDINARY_CLOUD_NAME` | Yes (for uploads) | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Yes (for uploads) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Yes (for uploads) | Cloudinary API secret |
| `GEMINI_API_KEY` | Optional | Google Gemini API key for admin movie metadata generation |
| `GEMINI_MODEL` | Optional | Gemini model name (default `gemini-2.5-flash`) |
