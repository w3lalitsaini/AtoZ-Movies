import { Router } from "express";
import {
  login,
  logout,
  me,
  refresh,
  register,
  resetPassword,
  sendOtp,
  verifyOtp,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";
import { authLimiter, otpLimiter } from "../middleware/rateLimit.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  sendOtpSchema,
  verifyAccountSchema,
} from "../validators/auth.validator.js";

const router = Router();

router.post("/send-otp", otpLimiter, validate(sendOtpSchema), sendOtp);
router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/verify-otp", authLimiter, validate(verifyAccountSchema), verifyOtp);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/logout", logout);
router.post("/refresh", refresh);
router.post(
  "/reset-password",
  authLimiter,
  validate(resetPasswordSchema),
  resetPassword
);
router.get("/me", authenticate, me);

export default router;
