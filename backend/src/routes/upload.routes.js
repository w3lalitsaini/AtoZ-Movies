import { Router } from "express";
import {
  deleteMedia,
  listMedia,
  uploadImage,
  uploadMiddleware,
} from "../controllers/upload.controller.js";
import { authenticate, authorize } from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticate, authorize("admin", "owner", "moderator"));

router.get("/", listMedia);
router.post("/", uploadMiddleware.single("file"), uploadImage);
router.delete("/:id", authorize("admin", "owner"), deleteMedia);

export default router;
