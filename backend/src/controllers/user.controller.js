import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Review from "../models/Review.js";
import WatchHistory from "../models/WatchHistory.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
    .select("-password")
    .populate("favorites", "title slug poster releaseYear rating category")
    .populate("watchlist", "title slug poster releaseYear rating category")
    .lean();

  if (!user) throw new ApiError(404, "User not found");
  res.json({ success: true, user });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, avatar } = req.body;
  const update = {};
  if (typeof name === "string" && name.trim().length >= 2) {
    update.name = name.trim().slice(0, 80);
  }
  if (typeof bio === "string") {
    update.bio = bio.trim().slice(0, 500);
  }
  if (typeof avatar === "string") {
    update.avatar = avatar.trim();
  }

  const user = await User.findByIdAndUpdate(
    req.user.id,
    { $set: update },
    { new: true }
  )
    .select("-password")
    .lean();

  res.json({ success: true, message: "Profile updated", user });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword || newPassword.length < 8) {
    throw new ApiError(
      400,
      "Current password and a strong new password (8+ chars) are required"
    );
  }

  const user = await User.findById(req.user.id).select("+password");
  if (!user) throw new ApiError(404, "User not found");

  const valid = await bcrypt.compare(currentPassword, user.password);
  if (!valid) {
    throw new ApiError(400, "Current password is incorrect");
  }

  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  res.json({ success: true, message: "Password updated successfully" });
});

export const toggleFavorite = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  const idx = user.favorites.findIndex((id) => id.toString() === movieId);
  let saved;
  if (idx >= 0) {
    user.favorites.splice(idx, 1);
    saved = false;
  } else {
    user.favorites.push(movieId);
    saved = true;
  }
  await user.save();
  res.json({ success: true, saved, favorites: user.favorites });
});

export const toggleWatchlist = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const user = await User.findById(req.user.id);
  if (!user) throw new ApiError(404, "User not found");

  const idx = user.watchlist.findIndex((id) => id.toString() === movieId);
  let saved;
  if (idx >= 0) {
    user.watchlist.splice(idx, 1);
    saved = false;
  } else {
    user.watchlist.push(movieId);
    saved = true;
  }
  await user.save();
  res.json({ success: true, saved, watchlist: user.watchlist });
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user.id })
    .populate("movie", "title slug poster releaseYear")
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});

export const getHistory = asyncHandler(async (req, res) => {
  const history = await WatchHistory.find({ user: req.user.id })
    .populate("movie", "title slug poster releaseYear rating category")
    .sort({ viewedAt: -1 })
    .limit(30)
    .lean();

  res.json({ success: true, history });
});

export const recordWatchHistory = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("privacy").lean();
  if (user?.privacy?.trackWatchHistory === false) {
    return res.json({ success: true, tracked: false });
  }
  await WatchHistory.findOneAndUpdate(
    { user: req.user.id, movie: req.params.movieId },
    { $set: { viewedAt: new Date() } },
    { upsert: true, new: true }
  );
  res.json({ success: true, tracked: true });
});
