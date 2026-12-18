# Database Schema & Compatibility Reference

## Collections Preserved
The Express backend (`AtoZ-Movies-Backend`) connects to the existing MongoDB Atlas database and preserves these 12 collections:

1. `users` — User accounts, hashed passwords, roles (`user`, `moderator`, `admin`), `tokenVersion`, `watchlist`, `favorites`, `isVerified`, `isBanned`.
2. `movies` — Movie catalog, `slug`, `poster`, `backdrop`, `trailerUrl`, `downloadLinks`, `genres`, `category`, `language`, `rating`, `status`, flags (`isFeatured`, `isTrending`, `isTopRated`).
3. `categories` — Content categories with `slug` and `isActive`.
4. `blogs` — Editorial articles with `slug`, `status` (`draft`/`published`), `author`, `category`.
5. `blogcomments` — Moderated user comments on blog posts.
6. `reviews` — User movie ratings and reviews with moderation `status`.
7. `newsletters` — Newsletter subscriber emails and status.
8. `otps` — Hashed 6-digit OTPs with `purpose` (`register`, `verify`, `reset-password`), `attempts`, and TTL expiration index.
9. `media` — Cloudinary asset metadata (`url`, `publicId`, `name`).
10. `sitesettings` — Global site name, tagline, contact email, and feature flags.
11. `auditlogs` — Admin action trail (`actorEmail`, `action`, `targetType`).
12. `watchhistories` — User watch history entries.

## Safety Rules
- Never drop or rename collections on production.
- All ID parameters are validated with `validateObjectId` middleware before querying Mongoose.
