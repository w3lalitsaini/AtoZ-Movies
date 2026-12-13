import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  avatar: string;
  role: "user" | "moderator" | "admin" | "owner";
  watchlist: mongoose.Types.ObjectId[];
  favorites: mongoose.Types.ObjectId[];
  isVerified: boolean;
  isBanned: boolean;
  banReason: string;
  bio: string;
  preferences?: {
    favoriteGenres: string[];
    preferredLanguages: string[];
    notifications: {
      emailReleases: boolean;
      emailModeration: boolean;
      inAppEnabled: boolean;
    };
  };
  privacy?: {
    trackWatchHistory: boolean;
    showProfilePublicly: boolean;
  };
  deletionRequestedAt?: Date;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    avatar: { type: String, default: "" },
    role: { type: String, enum: ["user", "moderator", "admin", "owner"], default: "user" },
    watchlist: [{ type: Schema.Types.ObjectId, ref: "Movie" }],
    favorites: [{ type: Schema.Types.ObjectId, ref: "Movie" }],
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

const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);

export default User;
