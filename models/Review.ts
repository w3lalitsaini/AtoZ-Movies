import mongoose, { Schema, Document, Model } from "mongoose";

export interface IReview extends Document {
  movie: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  rating: number;
  title?: string;
  content?: string;
  isApproved: boolean;
  status: "pending" | "approved" | "rejected";
  likes: number;
  likedBy: mongoose.Types.ObjectId[];
  reports: {
    user: mongoose.Types.ObjectId;
    reason: string;
    createdAt: Date;
  }[];
  moderationReason?: string;
  moderatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema = new Schema<IReview>(
  {
    movie: { type: Schema.Types.ObjectId, ref: "Movie", required: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: true, min: 1, max: 10 },
    title: { type: String, required: false, trim: true, default: "", maxlength: 150 },
    content: { type: String, required: false, default: "", maxlength: 3000 },
    isApproved: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    likes: { type: Number, default: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: "User" }],
    reports: [
      {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        reason: { type: String, required: true, maxlength: 500 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    moderationReason: { type: String, default: "" },
    moderatedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

ReviewSchema.index({ movie: 1, user: 1 }, { unique: true });
ReviewSchema.index({ movie: 1, isApproved: 1, createdAt: -1 });
ReviewSchema.index({ status: 1, createdAt: -1 });

const Review: Model<IReview> =
  mongoose.models.Review || mongoose.model<IReview>("Review", ReviewSchema);

export default Review;
