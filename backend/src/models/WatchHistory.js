import mongoose from "mongoose";

const WatchHistorySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: true,
    },
    viewedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

WatchHistorySchema.index({ user: 1, movie: 1 }, { unique: true });
WatchHistorySchema.index({ user: 1, viewedAt: -1 });

const WatchHistory =
  mongoose.models.WatchHistory ||
  mongoose.model("WatchHistory", WatchHistorySchema);
export default WatchHistory;
