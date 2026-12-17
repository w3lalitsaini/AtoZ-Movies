import mongoose from "mongoose";

const SiteSettingsSchema = new mongoose.Schema(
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

const SiteSettings =
  mongoose.models.SiteSettings ||
  mongoose.model("SiteSettings", SiteSettingsSchema);
export default SiteSettings;
