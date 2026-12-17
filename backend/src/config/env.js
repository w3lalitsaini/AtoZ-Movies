import dotenv from "dotenv";

dotenv.config();

const nodeEnv = process.env.NODE_ENV || "development";
export const isProd = nodeEnv === "production";

if (isProd) {
  const required = ["MONGODB_URI", "JWT_SECRET", "JWT_REFRESH_SECRET", "CLIENT_URL"];
  const missing = required.filter((key) => !process.env[key]?.trim());
  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(", ")}`
    );
  }
}

export const env = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  allowedOrigins: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || "",
  jwtSecret:
    process.env.JWT_SECRET?.trim() ||
    (isProd ? "" : "dev-only-jwt-secret-not-for-production"),
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET?.trim() ||
    (isProd ? "" : "dev-only-refresh-secret-not-for-production"),
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  brevoApiKey: process.env.BREVO_API_KEY?.trim() || "",
  brevoSenderEmail:
    process.env.BREVO_SENDER_EMAIL?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    "",
  emailHost:
    process.env.EMAIL_HOST || process.env.SMTP_HOST || "smtp-relay.brevo.com",
  emailPort: Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587),
  emailUser: process.env.EMAIL_USER || process.env.SMTP_USER || "",
  emailPassword: process.env.EMAIL_PASSWORD || process.env.SMTP_PASS || "",
  emailFrom: process.env.EMAIL_FROM || process.env.SMTP_FROM || "",
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || "",
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
};
