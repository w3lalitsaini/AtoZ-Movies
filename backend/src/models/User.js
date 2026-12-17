import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: "" },
    role: {
      type: String,
      enum: ["user", "moderator", "admin", "owner"],
      default: "user",
    },
    watchlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Movie" }],
    isVerified: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
    banReason: { type: String, default: "" },
    bio: { type: String, default: "" },
    preferences: {
      favoriteGenres: { type: [String], default: [] },
      preferredLanguages: { type: [String], default: [] },
      notifications: {
        emailReleases: { type: Boolean, default: false },
        emailModeration: { type: Boolean, default: true },
        inAppEnabled: { type: Boolean, default: true },
      },
    },
    privacy: {
      trackWatchHistory: { type: Boolean, default: true },
      showProfilePublicly: { type: Boolean, default: false },
    },
    deletionRequestedAt: { type: Date },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", UserSchema);
export default User;
