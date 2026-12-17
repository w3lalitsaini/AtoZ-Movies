import { Router } from "express";
import { subscribe, unsubscribe } from "../controllers/newsletter.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { newsletterSchema } from "../validators/comment.validator.js";

const router = Router();

router.post("/subscribe", validate(newsletterSchema), subscribe);
router.post("/unsubscribe", validate(newsletterSchema), unsubscribe);

export default router;
