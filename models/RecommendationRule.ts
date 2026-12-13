import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRecommendationRule extends Document {
  ruleKey: string;
  name: string;
  description: string;
  enabled: boolean;
  weight: number;
  updatedBy?: mongoose.Types.ObjectId;
  updatedAt: Date;
}

const RecommendationRuleSchema = new Schema<IRecommendationRule>(
  {
    ruleKey: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    enabled: { type: Boolean, default: true },
    weight: { type: Number, default: 1.0, min: 0, max: 5 },
    updatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

const RecommendationRule: Model<IRecommendationRule> =
  mongoose.models.RecommendationRule ||
  mongoose.model<IRecommendationRule>(
    "RecommendationRule",
    RecommendationRuleSchema
  );

export default RecommendationRule;
