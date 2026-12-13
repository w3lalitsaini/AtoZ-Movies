import mongoose, { Schema, Document, Model } from "mongoose";

export interface IBlog extends Document {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  author: mongoose.Types.ObjectId;
  tags: string[];
  category: string;
  status: "draft" | "published";
  views: number;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl?: string;
  scheduledAt?: Date;
  aiMetadata?: {
    seoScore: number;
    engagementScore: number;
    revenueGenerated: number;
    lastAgentAction: string;
  };
  humanApproved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BlogSchema = new Schema<IBlog>(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    excerpt: { type: String, required: true },
    content: { type: String, required: true },
    featuredImage: { type: String, default: "" },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    tags: [{ type: String }],
    category: { type: String, default: "general" },
    status: { type: String, enum: ["draft", "published"], default: "draft" },
    views: { type: Number, default: 0 },
    metaTitle: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    canonicalUrl: { type: String, default: "" },
    scheduledAt: { type: Date },
    aiMetadata: {
      seoScore: { type: Number, default: 0 },
      engagementScore: { type: Number, default: 0 },
      revenueGenerated: { type: Number, default: 0 },
      lastAgentAction: { type: String, default: "" },
    },
    humanApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

BlogSchema.index({ title: "text", content: "text" }, { language_override: "no_language" });
BlogSchema.index({ status: 1, createdAt: -1 });
BlogSchema.index({ category: 1, status: 1 });
BlogSchema.index({ tags: 1 });
BlogSchema.index({ author: 1 });

const Blog: Model<IBlog> =
  mongoose.models.Blog || mongoose.model<IBlog>("Blog", BlogSchema);

export default Blog;
