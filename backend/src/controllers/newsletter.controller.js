import Newsletter from "../models/Newsletter.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const subscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const existing = await Newsletter.findOne({ email }).lean();
  if (existing) {
    return res.json({
      success: true,
      message: "You are already subscribed to AtoZ Movies updates",
    });
  }
  await Newsletter.create({ email });
  res.status(201).json({
    success: true,
    message: "Subscribed successfully!",
  });
});

export const unsubscribe = asyncHandler(async (req, res) => {
  const { email } = req.body;
  await Newsletter.deleteOne({ email });
  res.json({
    success: true,
    message: "Unsubscribed successfully",
  });
});
