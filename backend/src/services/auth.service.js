import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import OTP from "../models/OTP.js";
import { env, isProd } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";
import { sendEmail } from "./email.service.js";
import { buildOtpEmailHtml } from "../templates/otpEmail.js";

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

export function signTokens(user) {
  const payload = {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    tokenVersion: user.tokenVersion ?? 0,
  };
  const accessToken = jwt.sign(payload, env.jwtSecret, { expiresIn: "15m" });
  const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: "7d",
  });
  return { accessToken, refreshToken };
}

export function setAuthCookies(res, { accessToken, refreshToken }) {
  const common = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
  res.cookie("accessToken", accessToken, { ...common, maxAge: 15 * 60 * 1000 });
  res.cookie("refreshToken", refreshToken, {
    ...common,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res) {
  const common = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "none" : "lax",
    path: "/",
  };
  res.clearCookie("accessToken", common);
  res.clearCookie("refreshToken", common);
}

export async function createAndSendOtp({ email, purpose = "register" }) {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await OTP.findOneAndUpdate(
    { email },
    { email, otp: hashedOtp, purpose, attempts: 0, expiresAt },
    { upsert: true, new: true }
  );

  await sendEmail({
    to: email,
    subject: "Your AtoZ Movies Verification Code",
    html: buildOtpEmailHtml({ otp, purpose }),
  });
}

async function verifyOtpRecord(email, otp) {
  const otpRecord = await OTP.findOne({ email });
  if (!otpRecord) {
    throw new ApiError(400, "Invalid or expired OTP");
  }
  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    await OTP.deleteOne({ _id: otpRecord._id });
    throw new ApiError(400, "OTP has expired. Please request a new one.");
  }
  if ((otpRecord.attempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    await OTP.deleteOne({ _id: otpRecord._id });
    throw new ApiError(429, "Too many failed OTP attempts. Please request a new code.");
  }
  const isMatch = await bcrypt.compare(otp, otpRecord.otp);
  if (!isMatch) {
    const nextAttempts = (otpRecord.attempts ?? 0) + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      await OTP.deleteOne({ _id: otpRecord._id });
    } else {
      await OTP.updateOne({ _id: otpRecord._id }, { $inc: { attempts: 1 } });
    }
    throw new ApiError(400, "Invalid or expired OTP");
  }
  return otpRecord;
}

export async function registerWithOtp({ name, email, password, otp }) {
  const existing = await User.findOne({ email }).select("_id").lean();
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }
  const otpRecord = await verifyOtpRecord(email, otp);
  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    isVerified: true,
    role: "user",
  });
  await OTP.deleteOne({ _id: otpRecord._id });
  return user;
}

export async function loginWithCredentials({ email, password }) {
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }
  if (user.isBanned) {
    throw new ApiError(403, user.banReason || "Your account has been suspended");
  }
  if (!user.isVerified) {
    throw new ApiError(403, "Please verify your email before signing in");
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid email or password");
  }
  return user;
}

export async function verifyAccountWithOtp({ email, otp }) {
  const otpRecord = await verifyOtpRecord(email, otp);
  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(400, "Invalid or expired OTP");
  }
  if (!user.isVerified) {
    user.isVerified = true;
    await user.save();
  }
  await OTP.deleteOne({ _id: otpRecord._id });
  return user;
}

export async function resetPasswordWithOtp({ email, otp, newPassword }) {
  const otpRecord = await verifyOtpRecord(email, otp);
  const user = await User.findOne({ email });
  if (!user) {
    throw new ApiError(400, "Invalid or expired OTP");
  }
  user.password = await bcrypt.hash(newPassword, 12);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();
  await OTP.deleteOne({ _id: otpRecord._id });
}
