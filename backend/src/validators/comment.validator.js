import { z } from "zod";

export const reviewCreateSchema = z.object({
  movieId: z.string().trim().min(1, "Movie ID is required"),
  rating: z.coerce.number().min(1).max(10),
  title: z.string().trim().max(150).optional().default(""),
  content: z.string().trim().min(3, "Review content is required").max(3000),
});

export const blogCommentCreateSchema = z.object({
  blogId: z.string().trim().min(1, "Blog ID is required"),
  content: z.string().trim().min(2, "Comment is required").max(2000),
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Valid email is required"),
});
