import mongoose, { Schema, Document, Model } from "mongoose";

export type RecommendationSection =
  | "recommended_for_you"
  | "similar_movies"
  | "because_you_liked"
  | "preferred_genres"
  | "preferred_languages"
  | "discover_new"
  | "trending_fallback";

export interface IRecommendationEvent extends Document {
  user?: mongoose.Types.ObjectId;
  movie: mongoose.Types.ObjectId;
  section: RecommendationSection;
  eventType: "impression" | "click";
  ruleKey?: string;
  createdAt: Date;
}

const RecommendationEventSchema = new Schema<IRecommendationEvent>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User" },
    movie: { type: Schema.Types.ObjectId, ref: "Movie", required: true },
    section: {
      type: String,
      enum: [
        "recommended_for_you",
        "similar_movies",
        "because_you_liked",
        "preferred_genres",
        "preferred_languages",
        "discover_new",
        "trending_fallback",
      ],
      required: true,
    },
    eventType: {
      type: String,
      enum: ["impression", "click"],
      required: true,
    },
    ruleKey: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

RecommendationEventSchema.index({ section: 1, eventType: 1, createdAt: -1 });
RecommendationEventSchema.index({ movie: 1, eventType: 1 });
RecommendationEventSchema.index({ createdAt: -1 });

const RecommendationEvent: Model<IRecommendationEvent> =
  mongoose.models.RecommendationEvent ||
  mongoose.model<IRecommendationEvent>(
    "RecommendationEvent",
    RecommendationEventSchema
  );

export default RecommendationEvent;
