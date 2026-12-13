import { z } from "zod";
import { isSafeExternalUrl, isSafeTrailerUrl } from "@/lib/security/url";

export const streamingLinkSchema = z.object({
  provider: z.string().trim().min(1, "Provider name is required").max(80),
  url: z
    .string()
    .trim()
    .refine(isSafeExternalUrl, "Streaming URL must be a valid public HTTP(S) URL"),
  territory: z.string().trim().min(2).max(10).default("IN"),
  availabilityType: z
    .enum(["subscription", "rent", "buy", "free", "ads"])
    .default("subscription"),
  verifiedAt: z.coerce.date().optional(),
  rightsNotes: z.string().trim().max(300).optional().default(""),
  isActive: z.boolean().default(true),
});

const safeOptionalUrl = z
  .string()
  .trim()
  .refine((val) => val === "" || isSafeExternalUrl(val), {
    message: "URL must be a valid public HTTP(S) URL",
  });

const safeOptionalTrailerUrl = z
  .string()
  .trim()
  .refine((val) => val === "" || isSafeTrailerUrl(val), {
    message: "Trailer URL must be a valid HTTPS YouTube or Vimeo URL",
  });

export const movieCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens")
    .max(220)
    .optional(),
  description: z.string().trim().min(1, "Description is required").max(10000),
  poster: z.string().trim().min(1, "Poster URL is required").refine(isSafeExternalUrl, "Invalid poster URL"),
  backdrop: safeOptionalUrl.optional().default(""),
  gallery: z.array(z.string().trim().refine(isSafeExternalUrl, "Invalid gallery URL")).max(30).optional().default([]),
  trailerUrl: safeOptionalTrailerUrl.optional().default(""),
  releaseYear: z.coerce.number().int().min(1900).max(2035),
  duration: z.coerce.number().int().min(0).max(1500).optional().default(0),
  imdbRating: z.coerce.number().min(0).max(10).optional().default(0),
  genres: z.array(z.string().trim().min(1).max(40)).max(15).optional().default([]),
  language: z.string().trim().min(1).max(60).optional().default("Hindi"),
  quality: z.array(z.string().trim().min(1).max(20)).max(10).optional().default([]),
  category: z.enum([
    "bollywood",
    "hollywood",
    "south-hindi",
    "dual-audio",
    "web-series",
  ]),
  mediaType: z.enum(["movie", "series"]).optional().default("movie"),
  isUpcoming: z.boolean().optional().default(false),
  cast: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        character: z.string().trim().max(100).optional().default(""),
        photo: safeOptionalUrl.optional().default(""),
      })
    )
    .max(40)
    .optional()
    .default([]),
  director: z.string().trim().max(120).optional().default(""),
  streamingLinks: z.array(streamingLinkSchema).max(20).optional().default([]),
  isTrending: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isTopRated: z.boolean().optional().default(false),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  platform: z.string().trim().max(100).optional().default(""),
  metaTitle: z.string().trim().max(160).optional().default(""),
  metaDescription: z.string().trim().max(320).optional().default(""),
  humanApproved: z.boolean().optional().default(true),
});

export const movieUpdateSchema = movieCreateSchema.partial();
