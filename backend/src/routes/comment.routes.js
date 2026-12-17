import { Router } from "express";
import {
  createBlogComment,
  createMovieReview,
  deleteOwnBlogComment,
  deleteOwnReview,
  listBlogComments,
  listMovieReviews,
  reportReview,
  toggleReviewLike,
  updateOwnBlogComment,
  updateOwnReview,
} from "../controllers/comment.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  blogCommentCreateSchema,
  reviewCreateSchema,
} from "../validators/comment.validator.js";

const router = Router();

router.get("/movie/:movieId", listMovieReviews);
router.post(
  "/movie",
  authenticate,
  validate(reviewCreateSchema),
  createMovieReview
);
router.put("/movie/:id", authenticate, updateOwnReview);
router.post("/movie/:id/like", authenticate, toggleReviewLike);
router.post("/movie/:id/report", authenticate, reportReview);
router.delete("/movie/:id", authenticate, deleteOwnReview);

router.get("/blog/:blogId", listBlogComments);
router.post(
  "/blog",
  authenticate,
  validate(blogCommentCreateSchema),
  createBlogComment
);
router.put("/blog/:id", authenticate, updateOwnBlogComment);
router.delete("/blog/:id", authenticate, deleteOwnBlogComment);

export default router;
