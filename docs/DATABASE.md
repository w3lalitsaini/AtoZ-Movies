# Database Compatibility & Schema Guide

All Express Mongoose models in `backend/src/models/` preserve the exact MongoDB collection names, field names, and indexes from the existing Next.js application so existing production data (users, movies, blogs, comments, reviews, media, newsletter subscribers, settings, audit logs) remains 100% compatible without destructive migrations.

## Preserved Collections
- `users` (`User.js`)
- `movies` (`Movie.js`)
- `categories` (`Category.js`)
- `blogs` (`Blog.js`)
- `blogcomments` (`BlogComment.js`)
- `reviews` (`Review.js`)
- `newsletters` (`Newsletter.js`)
- `otps` (`OTP.js`)
- `media` (`Media.js`)
- `sitesettings` (`SiteSettings.js`)
- `auditlogs` (`AuditLog.js`)
- `watchhistories` (`WatchHistory.js`)
