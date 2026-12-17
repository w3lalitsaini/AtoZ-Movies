import { Router } from "express";
import {
  changePassword,
  getHistory,
  getMyReviews,
  getProfile,
  recordWatchHistory,
  toggleFavorite,
  toggleWatchlist,
  updateProfile,
} from "../controllers/user.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate);

router.get("/profile", getProfile);
router.put("/profile", updateProfile);
router.put("/password", changePassword);
router.post("/favorites/:movieId", toggleFavorite);
router.post("/watchlist/:movieId", toggleWatchlist);
router.get("/reviews", getMyReviews);
router.get("/history", getHistory);
router.post("/history/:movieId", recordWatchHistory);

export default router;
