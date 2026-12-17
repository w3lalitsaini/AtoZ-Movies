import Blog from "../models/Blog.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listBlogs = asyncHandler(async (req, res) => {
  const { category = "", tag = "", q = "", page = "1", limit = "12" } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(30, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const filter = { status: "published" };
  if (category) filter.category = String(category);
  if (tag) filter.tags = String(tag);
  if (q && String(q).trim()) {
    const regex = new RegExp(
      String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i"
    );
    filter.$or = [{ title: regex }, { excerpt: regex }];
  }

  const [posts, total] = await Promise.all([
    Blog.find(filter)
      .populate("author", "name avatar")
      .select("title slug excerpt featuredImage category tags author views createdAt")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Blog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    posts,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
});

export const getBlogBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const post = await Blog.findOneAndUpdate(
    { slug: String(slug).toLowerCase(), status: "published" },
    { $inc: { views: 1 } },
    { new: true }
  )
    .populate("author", "name avatar bio")
    .lean();

  if (!post) {
    throw new ApiError(404, "Blog article not found");
  }

  const related = await Blog.find({
    status: "published",
    _id: { $ne: post._id },
    category: post.category,
  })
    .select("title slug excerpt featuredImage category createdAt")
    .sort({ createdAt: -1 })
    .limit(3)
    .lean();

  res.json({ success: true, post, related });
});
