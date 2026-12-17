import { Router } from "express";
import {
  createBlogComment,
  createMovieReview,
  deleteOwnBlogComment,
  deleteOwnReview,
  listBlogComments,
  listMovieReviews,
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
router.delete("/movie/:id", authenticate, deleteOwnReview);

router.get("/blog/:blogId", listBlogComments);
router.post(
  "/blog",
  authenticate,
  validate(blogCommentCreateSchema),
  createBlogComment
);
router.delete("/blog/:id", authenticate, deleteOwnBlogComment);

export default router;
