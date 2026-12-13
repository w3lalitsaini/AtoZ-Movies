import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAIJob extends Document {
  jobId: string;
  idempotencyKey?: string;
  initiatedBy: mongoose.Types.ObjectId;
  agentName?: string;
  jobType: "movie_draft" | "blog_draft" | "seo_enrichment" | "tmdb_enrichment";
  targetType: "Movie" | "Blog";
  targetId?: string;
  input: Record<string, unknown>;
  output: Record<string, unknown>;
  provider: string;
  modelName: string;
  status: "queued" | "enqueue_failed" | "running" | "completed" | "failed";
  attempts: number;
  durationMs?: number;
  approvalStatus: "pending" | "approved" | "rejected";
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  errorDetails?: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    estimatedCost?: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const AIJobSchema = new Schema<IAIJob>(
  {
    jobId: { type: String, required: true, unique: true, trim: true },
    idempotencyKey: { type: String, trim: true, unique: true, sparse: true },
    initiatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    agentName: { type: String, default: "writer", trim: true },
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
    provider: { type: String, default: "gemini" },
    modelName: { type: String, default: "gemini-2.5-flash" },
    status: {
      type: String,
      enum: ["queued", "enqueue_failed", "running", "completed", "failed"],
      default: "queued",
    },
    attempts: { type: Number, default: 0 },
    durationMs: { type: Number, default: 0 },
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
      totalTokens: { type: Number, default: 0 },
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
