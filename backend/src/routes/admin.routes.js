import { Router } from "express";
import {
  adminCreateBlog,
  adminCreateCategory,
  adminCreateMovie,
  adminDeleteBlog,
  adminDeleteCategory,
  adminDeleteMovie,
  adminExportNewsletter,
  adminGetSettings,
  adminListAuditLogs,
  adminListBlogs,
  adminListCategories,
  adminListMovies,
  adminListNewsletter,
  adminListReviews,
  adminListUsers,
  adminModerateBlogComment,
  adminModerateReview,
  adminUpdateBlog,
  adminUpdateCategory,
  adminUpdateMovie,
  adminUpdateSettings,
  adminUpdateUser,
  generateMovieWithGemini,
  getDashboardStats,
} from "../controllers/admin.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { blogCreateSchema, blogUpdateSchema } from "../validators/blog.validator.js";
import {
  movieCreateSchema,
  movieUpdateSchema,
} from "../validators/movie.validator.js";

const router = Router();

router.use(authenticate, authorize("admin", "owner", "moderator"));

router.get("/dashboard", getDashboardStats);

router.get("/movies", adminListMovies);
router.post(
  "/movies",
  authorize("admin", "owner"),
  validate(movieCreateSchema),
  adminCreateMovie
);
router.post(
  "/movies/generate",
  authorize("admin", "owner"),
  generateMovieWithGemini
);
router.put(
  "/movies/:id",
  authorize("admin", "owner"),
  validate(movieUpdateSchema),
  adminUpdateMovie
);
router.delete("/movies/:id", authorize("admin", "owner"), adminDeleteMovie);

router.get("/categories", adminListCategories);
router.post("/categories", authorize("admin", "owner"), adminCreateCategory);
router.put("/categories/:id", authorize("admin", "owner"), adminUpdateCategory);
router.delete("/categories/:id", authorize("admin", "owner"), adminDeleteCategory);

router.get("/blogs", adminListBlogs);
router.post("/blogs", validate(blogCreateSchema), adminCreateBlog);
router.put("/blogs/:id", validate(blogUpdateSchema), adminUpdateBlog);
router.delete("/blogs/:id", authorize("admin", "owner"), adminDeleteBlog);

router.get("/reviews", adminListReviews);
router.patch("/reviews/:id", adminModerateReview);
router.patch("/comments/:id", adminModerateBlogComment);

router.get("/users", authorize("admin", "owner"), adminListUsers);
router.patch("/users/:id", authorize("admin", "owner"), adminUpdateUser);

router.get("/newsletter", adminListNewsletter);
router.get(
  "/newsletter/export",
  authorize("admin", "owner"),
  adminExportNewsletter
);

router.get("/audit-logs", authorize("admin", "owner"), adminListAuditLogs);

router.get("/settings", authorize("admin", "owner"), adminGetSettings);
router.put("/settings", authorize("admin", "owner"), adminUpdateSettings);

export default router;
