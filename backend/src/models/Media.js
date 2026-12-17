import mongoose from "mongoose";

const MediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    name: { type: String, required: true },
    size: { type: Number, required: true },
    publicId: { type: String, required: true, index: true },
    format: { type: String, required: true },
  },
  { timestamps: true }
);

MediaSchema.index({ createdAt: -1 });

const Media = mongoose.models.Media || mongoose.model("Media", MediaSchema);
export default Media;
