import mongoose from "mongoose";

const OTPSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  otp: { type: String, required: true },
  purpose: {
    type: String,
    enum: ["register", "reset-password", "verify"],
    default: "register",
  },
  attempts: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

const OTP = mongoose.models.OTP || mongoose.model("OTP", OTPSchema);
export default OTP;
