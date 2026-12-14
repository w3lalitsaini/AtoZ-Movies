import bcrypt from "bcryptjs";
import crypto from "crypto";
import nodemailer from "nodemailer";
import connectDB from "@/lib/db";
import OTP, { IOTP } from "@/models/OTP";
import User from "@/models/User";

const MAX_OTP_ATTEMPTS = 5;
const OTP_TTL_MS = 5 * 60 * 1000;

export type OtpPurpose = "register" | "reset-password" | "verify";

export class AuthServiceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function createAndSendOtp(email: string, purpose: OtpPurpose = "register") {
  const brevoApiKey = process.env.BREVO_API_KEY?.trim();
  const smtpUser = process.env.SMTP_USER || process.env.EMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpFrom =
    process.env.BREVO_SENDER_EMAIL?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    smtpUser;

  if (!brevoApiKey && (!smtpUser || !smtpPass)) {
    throw new AuthServiceError(
      "Email service is not configured. Please contact support.",
      503
    );
  }

  if (brevoApiKey && !smtpFrom) {
    throw new AuthServiceError(
      "Email sender address is not configured. Please contact support.",
      503
    );
  }

  await connectDB();

  const otp = crypto.randomInt(100000, 1000000).toString();
  const hashedOtp = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);

  await OTP.findOneAndUpdate(
    { email },
    { email, otp: hashedOtp, purpose, attempts: 0, expiresAt },
    { upsert: true, new: true }
  );

  const subject = "Your AtoZ Movies Verification Code";
  const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 30px; background: #0f0f17; color: #fff; border-radius: 12px;">
        <h1 style="color: #e50914; margin: 0 0 16px;">AtoZ Movies</h1>
        <p style="color: #d1d5db;">Your one-time verification code is:</p>
        <div style="background: #1f1f2e; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
          <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #e50914;">${otp}</span>
        </div>
        <p style="color: #9ca3af; font-size: 13px;">This code expires in 5 minutes. Never share it with anyone.</p>
      </div>
    `;

  if (brevoApiKey) {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": brevoApiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "AtoZ Movies", email: smtpFrom },
        to: [{ email }],
        subject,
        htmlContent,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const errMsg =
        typeof errBody?.message === "string"
          ? errBody.message
          : `HTTP ${res.status}`;
      throw new Error(`Brevo API error (${res.status}): ${errMsg}`);
    }
    return;
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: { user: smtpUser, pass: smtpPass },
  });

  await transporter.sendMail({
    from: `"AtoZ Movies" <${smtpFrom}>`,
    to: email,
    subject,
    html: htmlContent,
  });
}

async function verifyOtpRecord(email: string, otp: string): Promise<IOTP> {
  const otpRecord = await OTP.findOne({ email });
  if (!otpRecord) {
    throw new AuthServiceError("Invalid or expired OTP", 400);
  }

  if (otpRecord.expiresAt.getTime() <= Date.now()) {
    await OTP.deleteOne({ _id: otpRecord._id });
    throw new AuthServiceError("OTP has expired. Please request a new one.", 400);
  }

  if ((otpRecord.attempts ?? 0) >= MAX_OTP_ATTEMPTS) {
    await OTP.deleteOne({ _id: otpRecord._id });
    throw new AuthServiceError(
      "Too many failed OTP attempts. Please request a new code.",
      429
    );
  }

  const isMatch = await bcrypt.compare(otp, otpRecord.otp);
  if (!isMatch) {
    const nextAttempts = (otpRecord.attempts ?? 0) + 1;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      await OTP.deleteOne({ _id: otpRecord._id });
    } else {
      await OTP.updateOne({ _id: otpRecord._id }, { $inc: { attempts: 1 } });
    }
    throw new AuthServiceError("Invalid or expired OTP", 400);
  }

  return otpRecord;
}

export async function registerUserWithOtp(input: {
  name: string;
  email: string;
  password: string;
  otp: string;
}) {
  await connectDB();

  const existing = await User.findOne({ email: input.email }).select("_id").lean();
  if (existing) {
    throw new AuthServiceError("An account with this email already exists", 409);
  }

  const otpRecord = await verifyOtpRecord(input.email, input.otp);

  const hashedPassword = await bcrypt.hash(input.password, 12);

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: hashedPassword,
    isVerified: true,
    role: "user",
  });

  // Consume OTP only after user creation succeeds
  await OTP.deleteOne({ _id: otpRecord._id });

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
  };
}

export async function resetPasswordWithOtp(input: {
  email: string;
  otp: string;
  newPassword: string;
}) {
  await connectDB();

  const otpRecord = await verifyOtpRecord(input.email, input.otp);

  const user = await User.findOne({ email: input.email });
  if (!user) {
    // Generic error to avoid leaking account existence
    throw new AuthServiceError("Invalid or expired OTP", 400);
  }

  user.password = await bcrypt.hash(input.newPassword, 12);
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  await user.save();

  // Consume OTP only after password update succeeds
  await OTP.deleteOne({ _id: otpRecord._id });
}

export async function verifyAccountWithOtp(input: {
  email: string;
  otp: string;
}) {
  await connectDB();

  const otpRecord = await verifyOtpRecord(input.email, input.otp);

  const user = await User.findOne({ email: input.email });
  if (!user) {
    throw new AuthServiceError("Invalid or expired OTP", 400);
  }

  if (!user.isVerified) {
    user.isVerified = true;
    await user.save();
  }

  await OTP.deleteOne({ _id: otpRecord._id });
  return { email: user.email, isVerified: true };
}
