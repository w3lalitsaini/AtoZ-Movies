import { z } from "zod";

const streamingLinkSchema = z.object({
  provider: z.string().trim().min(1).max(80),
  url: z.string().trim().url("Streaming link must be a valid URL"),
  territory: z.string().trim().max(10).optional().default("IN"),
  availabilityType: z
    .enum(["subscription", "rent", "buy", "free", "ads"])
    .optional()
    .default("subscription"),
  rightsNotes: z.string().trim().max(300).optional().default(""),
  isActive: z.boolean().optional().default(true),
});

export const movieCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z.string().trim().max(220).optional(),
  description: z.string().trim().min(1, "Description is required"),
  poster: z.string().trim().min(1, "Poster URL is required"),
  backdrop: z.string().trim().optional().default(""),
  gallery: z.array(z.string().trim()).optional().default([]),
  trailerUrl: z.string().trim().optional().default(""),
  releaseYear: z.coerce.number().int().min(1900).max(2100),
  duration: z.coerce.number().int().min(0).max(1000).optional().default(0),
  rating: z.coerce.number().min(0).max(10).optional().default(0),
  imdbRating: z.coerce.number().min(0).max(10).optional().default(0),
  genres: z.array(z.string().trim()).optional().default([]),
  language: z.string().trim().optional().default("Hindi"),
  quality: z.array(z.string().trim()).optional().default([]),
  category: z.enum([
    "bollywood",
    "hollywood",
    "south-hindi",
    "dual-audio",
    "web-series",
  ]),
  cast: z
    .array(
      z.object({
        name: z.string().trim(),
        character: z.string().trim().optional().default(""),
        photo: z.string().trim().optional().default(""),
      })
    )
    .optional()
    .default([]),
  director: z.string().trim().optional().default(""),
  streamingLinks: z.array(streamingLinkSchema).optional().default([]),
  mediaType: z.enum(["movie", "series"]).optional().default("movie"),
  isUpcoming: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isTopRated: z.boolean().optional().default(false),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  platform: z.string().trim().optional().default(""),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
});

export const movieUpdateSchema = movieCreateSchema.partial();
