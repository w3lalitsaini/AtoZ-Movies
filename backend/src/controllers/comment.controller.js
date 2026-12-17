import Review from "../models/Review.js";
import BlogComment from "../models/BlogComment.js";
import Movie from "../models/Movie.js";
import Blog from "../models/Blog.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

async function recalculateMovieRating(movieId) {
  const stats = await Review.aggregate([
    { $match: { movie: movieId, isApproved: true } },
    {
      $group: {
        _id: "$movie",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0]?.avgRating ? Number(stats[0].avgRating.toFixed(1)) : 0;
  const count = stats[0]?.count || 0;
  await Movie.findByIdAndUpdate(movieId, { rating: avg, reviewCount: count });
}

export const listMovieReviews = asyncHandler(async (req, res) => {
  const { movieId } = req.params;
  const reviews = await Review.find({ movie: movieId, isApproved: true })
    .populate("user", "name avatar")
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});

export const createMovieReview = asyncHandler(async (req, res) => {
  const { movieId, rating, title, content } = req.body;
  const movie = await Movie.findById(movieId).select("_id").lean();
  if (!movie) {
    throw new ApiError(404, "Movie not found");
  }

  const existing = await Review.findOne({ movie: movieId, user: req.user.id });
  if (existing) {
    throw new ApiError(409, "You have already reviewed this movie");
  }

  const review = await Review.create({
    movie: movieId,
    user: req.user.id,
    rating,
    title,
    content,
    isApproved: false,
    status: "pending",
  });

  res.status(201).json({
    success: true,
    message: "Review submitted and awaiting moderation",
    review,
  });
});

export const updateOwnReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, "Review not found");
  if (review.user.toString() !== req.user.id) {
    throw new ApiError(403, "You can only edit your own review");
  }
  if (typeof req.body.rating === "number") review.rating = req.body.rating;
  if (typeof req.body.title === "string") review.title = req.body.title.trim();
  if (typeof req.body.content === "string") review.content = req.body.content.trim();
  review.status = "pending";
  review.isApproved = false;
  await review.save();
  await recalculateMovieRating(review.movie);
  res.json({ success: true, message: "Review updated and queued for moderation", review });
});

export const toggleReviewLike = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, "Review not found");
  const idx = review.likedBy.findIndex((id) => id.toString() === req.user.id);
  let liked;
  if (idx >= 0) {
    review.likedBy.splice(idx, 1);
    liked = false;
  } else {
    review.likedBy.push(req.user.id);
    liked = true;
  }
  review.likes = review.likedBy.length;
  await review.save();
  res.json({ success: true, liked, likes: review.likes });
});

export const reportReview = asyncHandler(async (req, res) => {
  const reason = String(req.body?.reason || "").trim();
  if (!reason) throw new ApiError(400, "Report reason is required");
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, "Review not found");
  const alreadyReported = review.reports.some(
    (r) => r.user.toString() === req.user.id
  );
  if (!alreadyReported) {
    review.reports.push({ user: req.user.id, reason: reason.slice(0, 500) });
    await review.save();
  }
  res.json({ success: true, message: "Review reported for moderation" });
});

export const deleteOwnReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new ApiError(404, "Review not found");
  }
  if (
    review.user.toString() !== req.user.id &&
    !["admin", "owner", "moderator"].includes(req.user.role)
  ) {
    throw new ApiError(403, "You can only delete your own review");
  }

  const movieId = review.movie;
  await review.deleteOne();
  await recalculateMovieRating(movieId);

  res.json({ success: true, message: "Review deleted" });
});

export const listBlogComments = asyncHandler(async (req, res) => {
  const { blogId } = req.params;
  const comments = await BlogComment.find({ blog: blogId, isApproved: true })
    .populate("user", "name avatar")
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, comments });
});

export const createBlogComment = asyncHandler(async (req, res) => {
  const { blogId, content } = req.body;
  const blog = await Blog.findById(blogId).select("_id").lean();
  if (!blog) {
    throw new ApiError(404, "Blog article not found");
  }

  const comment = await BlogComment.create({
    blog: blogId,
    user: req.user.id,
    content,
    isApproved: false,
  });

  res.status(201).json({
    success: true,
    message: "Comment submitted for moderation",
    comment,
  });
});

export const updateOwnBlogComment = asyncHandler(async (req, res) => {
  const content = String(req.body?.content || "").trim();
  if (content.length < 2) throw new ApiError(400, "Comment is too short");
  const comment = await BlogComment.findById(req.params.id);
  if (!comment) throw new ApiError(404, "Comment not found");
  if (comment.user.toString() !== req.user.id) {
    throw new ApiError(403, "You can only edit your own comment");
  }
  comment.content = content.slice(0, 2000);
  comment.isApproved = false;
  await comment.save();
  res.json({ success: true, message: "Comment updated for moderation", comment });
});

export const deleteOwnBlogComment = asyncHandler(async (req, res) => {
  const comment = await BlogComment.findById(req.params.id);
  if (!comment) {
    throw new ApiError(404, "Comment not found");
  }
  if (
    comment.user.toString() !== req.user.id &&
    !["admin", "owner", "moderator"].includes(req.user.role)
  ) {
    throw new ApiError(403, "You can only delete your own comment");
  }

  await comment.deleteOne();
  res.json({ success: true, message: "Comment deleted" });
});
