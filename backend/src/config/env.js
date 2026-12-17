import dotenv from "dotenv";

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  mongodbUri: process.env.MONGODB_URI || "",
  jwtSecret: process.env.JWT_SECRET || "dev-jwt-secret-change-in-production",
  jwtRefreshSecret:
    process.env.JWT_REFRESH_SECRET ||
    process.env.JWT_SECRET ||
    "dev-refresh-secret-change-in-production",
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || "",
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || "",
  brevoApiKey: process.env.BREVO_API_KEY?.trim() || "",
  brevoSenderEmail:
    process.env.BREVO_SENDER_EMAIL?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    "",
  emailHost: process.env.EMAIL_HOST || process.env.SMTP_HOST || "smtp-relay.brevo.com",
  emailPort: Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587),
  emailUser: process.env.EMAIL_USER || process.env.SMTP_USER || "",
  emailPassword: process.env.EMAIL_PASSWORD || process.env.SMTP_PASS || "",
  emailFrom: process.env.EMAIL_FROM || process.env.SMTP_FROM || "",
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || "",
  geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash",
};

export const isProd = env.nodeEnv === "production";
