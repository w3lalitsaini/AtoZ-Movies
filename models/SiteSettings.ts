import mongoose, { Schema, Document, Model } from "mongoose";

export interface ISiteSettings extends Document {
  key: string;
  siteName: string;
  tagline: string;
  logoUrl: string;
  faviconUrl: string;
  contactEmail: string;
  socialLinks: {
    twitter?: string;
    instagram?: string;
    youtube?: string;
    telegram?: string;
  };
  seoDefaults: {
    metaTitle?: string;
    metaDescription?: string;
    ogImage?: string;
  };
  featureFlags: {
    recommendationsEnabled: boolean;
    aiAssistantEnabled: boolean;
    autoApproveTrustedReviews: boolean;
    maintenanceMode: boolean;
  };
  updatedAt: Date;
}

const SiteSettingsSchema = new Schema<ISiteSettings>(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    siteName: { type: String, default: "AtoZ Movies" },
    tagline: {
      type: String,
      default: "Discover movies, web series, trailers & official streaming.",
    },
    logoUrl: { type: String, default: "" },
    faviconUrl: { type: String, default: "/favicon.png" },
    contactEmail: { type: String, default: "" },
    socialLinks: {
      twitter: { type: String, default: "" },
      instagram: { type: String, default: "" },
      youtube: { type: String, default: "" },
      telegram: { type: String, default: "" },
    },
    seoDefaults: {
      metaTitle: { type: String, default: "AtoZ Movies — Movie Discovery" },
      metaDescription: {
        type: String,
        default:
          "Explore curated movies, web series, trailers, reviews, and authorized streaming availability.",
      },
      ogImage: { type: String, default: "" },
    },
    featureFlags: {
      recommendationsEnabled: { type: Boolean, default: true },
      aiAssistantEnabled: { type: Boolean, default: true },
      autoApproveTrustedReviews: { type: Boolean, default: false },
      maintenanceMode: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

const SiteSettings: Model<ISiteSettings> =
  mongoose.models.SiteSettings ||
  mongoose.model<ISiteSettings>("SiteSettings", SiteSettingsSchema);

export default SiteSettings;
