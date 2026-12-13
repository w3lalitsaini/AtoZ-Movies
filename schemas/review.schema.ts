import mongoose from "mongoose";
import { z } from "zod";

export const createReviewSchema = z.object({
  movieId: z
    .string()
    .refine((val) => mongoose.isValidObjectId(val), "Invalid movie ID"),
  rating: z.coerce.number().int().min(1).max(10),
  title: z.string().trim().max(150).optional().default(""),
  content: z.string().trim().max(3000).optional().default(""),
});

export const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(10).optional(),
  title: z.string().trim().max(150).optional(),
  content: z.string().trim().max(3000).optional(),
});

export const reportReviewSchema = z.object({
  reason: z.string().trim().min(5, "Please provide a reason").max(500),
});
