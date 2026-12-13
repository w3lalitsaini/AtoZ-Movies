import mongoose, { Schema, Document, Model } from "mongoose";

export interface IWatchHistory extends Document {
  user: mongoose.Types.ObjectId;
  movie: mongoose.Types.ObjectId;
  viewedAt: Date;
}

const WatchHistorySchema = new Schema<IWatchHistory>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  movie: { type: Schema.Types.ObjectId, ref: "Movie", required: true },
  viewedAt: { type: Date, default: Date.now },
});

WatchHistorySchema.index({ user: 1, movie: 1 }, { unique: true });
WatchHistorySchema.index({ user: 1, viewedAt: -1 });

const WatchHistory: Model<IWatchHistory> =
  mongoose.models.WatchHistory ||
  mongoose.model<IWatchHistory>("WatchHistory", WatchHistorySchema);

export default WatchHistory;
