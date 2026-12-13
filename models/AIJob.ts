import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAIJob extends Document {
  jobId: string;
  initiatedBy: mongoose.Types.ObjectId;
  jobType: "movie_draft" | "blog_draft" | "seo_enrichment" | "tmdb_enrichment";
  targetType: "Movie" | "Blog";
  targetId?: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  provider: string;
  modelName: string;
  status: "queued" | "running" | "completed" | "failed";
  approvalStatus: "pending" | "approved" | "rejected";
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  errorDetails?: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    estimatedCost?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const AIJobSchema = new Schema<IAIJob>(
  {
    jobId: { type: String, required: true, unique: true, trim: true },
    initiatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    jobType: {
      type: String,
      enum: ["movie_draft", "blog_draft", "seo_enrichment", "tmdb_enrichment"],
      required: true,
    },
    targetType: {
      type: String,
      enum: ["Movie", "Blog"],
      required: true,
    },
    targetId: { type: String, default: "" },
    input: { type: Schema.Types.Mixed, default: {} },
    output: { type: Schema.Types.Mixed, default: {} },
    provider: { type: String, default: "groq" },
    modelName: { type: String, default: "llama-3.3-70b-versatile" },
    status: {
      type: String,
      enum: ["queued", "running", "completed", "failed"],
      default: "completed",
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    approvedBy: { type: Schema.Types.ObjectId, ref: "User" },
    approvedAt: { type: Date },
    errorDetails: { type: String, default: "" },
    usage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      estimatedCost: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

AIJobSchema.index({ approvalStatus: 1, createdAt: -1 });
AIJobSchema.index({ initiatedBy: 1, createdAt: -1 });

const AIJob: Model<IAIJob> =
  mongoose.models.AIJob || mongoose.model<IAIJob>("AIJob", AIJobSchema);

export default AIJob;
