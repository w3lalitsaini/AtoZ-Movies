import { GoogleGenAI } from "@google/genai";
import Movie from "../models/Movie.js";
import Blog from "../models/Blog.js";
import Category from "../models/Category.js";
import Review from "../models/Review.js";
import BlogComment from "../models/BlogComment.js";
import User from "../models/User.js";
import Newsletter from "../models/Newsletter.js";
import SiteSettings from "../models/SiteSettings.js";
import AuditLog from "../models/AuditLog.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { slugify } from "../utils/slugify.js";
import { recordAudit } from "../services/audit.service.js";

export const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalMovies,
    publishedMovies,
    totalUsers,
    totalBlogs,
    pendingReviews,
    pendingComments,
    totalSubscribers,
    recentActivity,
  ] = await Promise.all([
    Movie.countDocuments(),
    Movie.countDocuments({ status: "active" }),
    User.countDocuments(),
    Blog.countDocuments(),
    Review.countDocuments({ status: "pending" }),
    BlogComment.countDocuments({ isApproved: false }),
    Newsletter.countDocuments(),
    AuditLog.find().sort({ createdAt: -1 }).limit(12).lean(),
  ]);

  res.json({
    success: true,
    stats: {
      totalMovies,
      publishedMovies,
      totalUsers,
      totalBlogs,
      pendingReviews,
      pendingComments,
      totalSubscribers,
    },
    recentActivity,
  });
});

// ─── Movies CRUD ──────────────────────────────────────────────
export const adminListMovies = asyncHandler(async (_req, res) => {
  const movies = await Movie.find().sort({ createdAt: -1 }).limit(200).lean();
  res.json({ success: true, movies });
});

export const adminCreateMovie = asyncHandler(async (req, res) => {
  const baseSlug = req.body.slug ? slugify(req.body.slug) : slugify(req.body.title);
  const existing = await Movie.findOne({ slug: baseSlug }).lean();
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const movie = await Movie.create({
    ...req.body,
    slug,
    humanApproved: true,
  });

  await recordAudit({
    actor: req.user,
    action: "movie.create",
    targetType: "Movie",
    targetId: movie._id.toString(),
    metadata: { title: movie.title },
  });

  res.status(201).json({ success: true, movie });
});

export const adminUpdateMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!movie) throw new ApiError(404, "Movie not found");

  await recordAudit({
    actor: req.user,
    action: "movie.update",
    targetType: "Movie",
    targetId: movie._id.toString(),
    metadata: { title: movie.title },
  });

  res.json({ success: true, movie });
});

export const adminDeleteMovie = asyncHandler(async (req, res) => {
  const movie = await Movie.findByIdAndDelete(req.params.id);
  if (!movie) throw new ApiError(404, "Movie not found");

  await recordAudit({
    actor: req.user,
    action: "movie.delete",
    targetType: "Movie",
    targetId: req.params.id,
    metadata: { title: movie.title },
  });

  res.json({ success: true, message: "Movie deleted" });
});

export const generateMovieWithGemini = asyncHandler(async (req, res) => {
  const title = String(req.body?.title || "").trim();
  if (!title) throw new ApiError(400, "Movie title is required");
  if (!env.geminiApiKey) {
    throw new ApiError(503, "GEMINI_API_KEY is not configured");
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const response = await ai.models.generateContent({
    model: env.geminiModel,
    contents: `Generate detailed movie metadata for "${title}". Return ONLY valid JSON with fields: description (string), releaseYear (number), duration (number), imdbRating (number), director (string), cast (array of {name, character}), genres (array of strings), metaTitle (string), metaDescription (string), category (one of: bollywood, hollywood, south-hindi, dual-audio, web-series), language (string).`,
  });

  const rawText = (response.text || "").replace(/```json|```/gi, "").trim();
  let metadata;
  try {
    metadata = JSON.parse(rawText);
  } catch {
    throw new ApiError(502, "Gemini returned invalid JSON format");
  }

  res.json({ success: true, data: metadata, model: env.geminiModel });
});

// ─── Categories / Genres CRUD ─────────────────────────────────
export const adminListCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ order: 1, name: 1 }).lean();
  res.json({ success: true, categories });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const { name, description = "", image = "", order = 0, isActive = true } = req.body;
  if (!name?.trim()) throw new ApiError(400, "Category name is required");
  const slug = slugify(name);
  const category = await Category.create({
    name: name.trim(),
    slug,
    description,
    image,
    order,
    isActive,
  });
  res.status(201).json({ success: true, category });
});

export const adminUpdateCategory = asyncHandler(async (req, res) => {
  const { name, description, image, order, isActive } = req.body;
  const update = {};
  if (typeof name === "string" && name.trim()) {
    update.name = name.trim();
    update.slug = slugify(name);
  }
  if (typeof description === "string") update.description = description;
  if (typeof image === "string") update.image = image;
  if (typeof order === "number") update.order = order;
  if (typeof isActive === "boolean") update.isActive = isActive;

  const category = await Category.findByIdAndUpdate(
    req.params.id,
    { $set: update },
    { new: true }
  );
  if (!category) throw new ApiError(404, "Category not found");
  res.json({ success: true, category });
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  const existing = await Category.findById(req.params.id).lean();
  if (!existing) throw new ApiError(404, "Category not found");

  const linkedMovies = await Movie.countDocuments({ category: existing.slug });
  if (linkedMovies > 0) {
    throw new ApiError(
      409,
      `Cannot delete category with ${linkedMovies} linked movies`
    );
  }

  await Category.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: "Category deleted" });
});

// ─── Blogs CRUD ───────────────────────────────────────────────
export const adminListBlogs = asyncHandler(async (_req, res) => {
  const posts = await Blog.find()
    .populate("author", "name email")
    .sort({ createdAt: -1 })
    .lean();
  res.json({ success: true, posts });
});

export const adminCreateBlog = asyncHandler(async (req, res) => {
  const baseSlug = req.body.slug ? slugify(req.body.slug) : slugify(req.body.title);
  const existing = await Blog.findOne({ slug: baseSlug }).lean();
  const slug = existing ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

  const post = await Blog.create({
    ...req.body,
    slug,
    author: req.user.id,
    humanApproved: true,
  });

  await recordAudit({
    actor: req.user,
    action: "blog.create",
    targetType: "Blog",
    targetId: post._id.toString(),
    metadata: { title: post.title },
  });

  res.status(201).json({ success: true, post });
});

export const adminUpdateBlog = asyncHandler(async (req, res) => {
  const post = await Blog.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!post) throw new ApiError(404, "Blog article not found");
  res.json({ success: true, post });
});

export const adminDeleteBlog = asyncHandler(async (req, res) => {
  const post = await Blog.findByIdAndDelete(req.params.id);
  if (!post) throw new ApiError(404, "Blog article not found");
  res.json({ success: true, message: "Blog article deleted" });
});

// ─── Moderation (Reviews & Blog Comments) ─────────────────────
export const adminListReviews = asyncHandler(async (_req, res) => {
  const [reviews, comments] = await Promise.all([
    Review.find()
      .populate("movie", "title slug")
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
    BlogComment.find()
      .populate("blog", "title slug")
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);
  res.json({ success: true, reviews, comments });
});

export const adminModerateReview = asyncHandler(async (req, res) => {
  const { decision, reason = "" } = req.body;
  if (!["approved", "rejected"].includes(decision)) {
    throw new ApiError(400, "Decision must be approved or rejected");
  }
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        status: decision,
        isApproved: decision === "approved",
        moderationReason: reason,
        moderatedBy: req.user.id,
      },
    },
    { new: true }
  );
  if (!review) throw new ApiError(404, "Review not found");
  res.json({ success: true, review });
});

export const adminModerateBlogComment = asyncHandler(async (req, res) => {
  const { isApproved } = req.body;
  const comment = await BlogComment.findByIdAndUpdate(
    req.params.id,
    { $set: { isApproved: Boolean(isApproved) } },
    { new: true }
  );
  if (!comment) throw new ApiError(404, "Comment not found");
  res.json({ success: true, comment });
});

// ─── Users, Newsletter, Settings, Audit ───────────────────────
export const adminListUsers = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .select("-password")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();
  res.json({ success: true, users });
});

export const adminUpdateUser = asyncHandler(async (req, res) => {
  const { role, isBanned, banReason } = req.body;
  const target = await User.findById(req.params.id);
  if (!target) throw new ApiError(404, "User not found");

  if (role) {
    if (role === "owner" && req.user.role !== "owner") {
      throw new ApiError(403, "Only owner can assign owner role");
    }
    target.role = role;
  }
  if (typeof isBanned === "boolean") {
    target.isBanned = isBanned;
    target.banReason = banReason || "";
    if (isBanned) target.tokenVersion = (target.tokenVersion ?? 0) + 1;
  }
  await target.save();

  await recordAudit({
    actor: req.user,
    action: "user.update",
    targetType: "User",
    targetId: target._id.toString(),
    metadata: { role: target.role, isBanned: target.isBanned },
  });

  res.json({ success: true, user: target });
});

export const adminListNewsletter = asyncHandler(async (_req, res) => {
  const subscribers = await Newsletter.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, subscribers });
});

export const adminExportNewsletter = asyncHandler(async (_req, res) => {
  const subscribers = await Newsletter.find().sort({ createdAt: -1 }).lean();
  const safeCell = (val) => {
    const str = String(val ?? "").replace(/"/g, '""');
    const neutralized = /^[=+\-@]/.test(str) ? `'${str}` : str;
    return `"${neutralized}"`;
  };
  const rows = [
    "email,subscribedAt",
    ...subscribers.map(
      (s) => `${safeCell(s.email)},${safeCell(s.createdAt?.toISOString?.() || "")}`
    ),
  ];
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    'attachment; filename="newsletter-subscribers.csv"'
  );
  res.send(rows.join("\n"));
});

export const adminListAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, logs });
});

export const adminGetSettings = asyncHandler(async (_req, res) => {
  const settings = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();
  res.json({ success: true, settings });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.findOneAndUpdate(
    { key: "default" },
    { $set: req.body },
    { upsert: true, new: true }
  ).lean();

  await recordAudit({
    actor: req.user,
    action: "settings.update",
    targetType: "SiteSettings",
    targetId: "default",
  });

  res.json({ success: true, settings });
});
