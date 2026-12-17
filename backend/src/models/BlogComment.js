import mongoose from "mongoose";

const BlogCommentSchema = new mongoose.Schema(
  {
    blog: { type: mongoose.Schema.Types.ObjectId, ref: "Blog", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, trim: true, maxlength: 2000 },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

BlogCommentSchema.index({ blog: 1, isApproved: 1, createdAt: -1 });

const BlogComment =
  mongoose.models.BlogComment ||
  mongoose.model("BlogComment", BlogCommentSchema);
export default BlogComment;
