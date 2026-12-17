import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  clearAuthCookies,
  createAndSendOtp,
  loginWithCredentials,
  registerWithOtp,
  resetPasswordWithOtp,
  setAuthCookies,
  signTokens,
  verifyAccountWithOtp,
} from "../services/auth.service.js";

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    avatar: user.avatar || "",
    role: user.role,
    isVerified: Boolean(user.isVerified),
    bio: user.bio || "",
  };
}

export const sendOtp = asyncHandler(async (req, res) => {
  await createAndSendOtp(req.body);
  res.json({ success: true, message: "Verification code sent to your email" });
});

export const register = asyncHandler(async (req, res) => {
  const user = await registerWithOtp(req.body);
  const tokens = signTokens(user);
  setAuthCookies(res, tokens);
  res.status(201).json({
    success: true,
    message: "Account created successfully",
    user: serializeUser(user),
  });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const user = await verifyAccountWithOtp(req.body);
  res.json({
    success: true,
    message: "Account verified successfully. You can now sign in.",
    user: serializeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const user = await loginWithCredentials(req.body);
  const tokens = signTokens(user);
  setAuthCookies(res, tokens);
  res.json({
    success: true,
    message: "Signed in successfully",
    user: serializeUser(user),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookies(res);
  res.json({ success: true, message: "Signed out successfully" });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    throw new ApiError(401, "Refresh token missing");
  }
  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }
  const user = await User.findById(decoded.id);
  if (!user || user.isBanned || (user.tokenVersion ?? 0) !== (decoded.tokenVersion ?? 0)) {
    clearAuthCookies(res);
    throw new ApiError(401, "Session expired");
  }
  const tokens = signTokens(user);
  setAuthCookies(res, tokens);
  res.json({ success: true, user: serializeUser(user) });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await resetPasswordWithOtp(req.body);
  res.json({ success: true, message: "Password reset successfully" });
});

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
