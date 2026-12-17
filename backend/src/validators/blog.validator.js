import { z } from "zod";

export const blogCreateSchema = z.object({
  title: z.string().trim().min(2, "Title is required").max(220),
  slug: z.string().trim().max(240).optional(),
  excerpt: z.string().trim().min(10, "Excerpt is required").max(500),
  content: z.string().trim().min(20, "Content is required"),
  featuredImage: z.string().trim().optional().default(""),
  tags: z.array(z.string().trim()).optional().default([]),
  category: z.string().trim().optional().default("general"),
  status: z.enum(["draft", "published"]).optional().default("draft"),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
  canonicalUrl: z.string().trim().optional().default(""),
});

export const blogUpdateSchema = blogCreateSchema.partial();
