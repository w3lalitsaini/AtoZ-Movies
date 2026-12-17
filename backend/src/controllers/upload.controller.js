import multer from "multer";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import Media from "../models/Media.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { recordAudit } from "../services/audit.service.js";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new ApiError(400, "Only JPEG, PNG, WEBP, and AVIF images are allowed"));
    }
    cb(null, true);
  },
});

export const uploadImage = asyncHandler(async (req, res) => {
  if (!isCloudinaryConfigured()) {
    throw new ApiError(503, "Cloudinary is not configured on the server");
  }
  if (!req.file) {
    throw new ApiError(400, "Image file is required");
  }

  const folder = String(req.body?.folder || "atoz-movies").replace(
    /[^a-zA-Z0-9/_-]/g,
    ""
  );

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ quality: "auto", fetch_format: "auto" }],
      },
      (err, uploaded) => {
        if (err) reject(err);
        else resolve(uploaded);
      }
    );
    stream.end(req.file.buffer);
  });

  const media = await Media.create({
    url: result.secure_url,
    name: req.file.originalname,
    size: result.bytes || req.file.size,
    publicId: result.public_id,
    format: result.format || "webp",
  });

  await recordAudit({
    actor: req.user,
    action: "upload.create",
    targetType: "Media",
    targetId: media._id.toString(),
    metadata: { publicId: media.publicId },
  });

  res.status(201).json({ success: true, media });
});

export const listMedia = asyncHandler(async (_req, res) => {
  const media = await Media.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json({ success: true, media });
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const media = await Media.findById(req.params.id);
  if (!media) {
    throw new ApiError(404, "Media asset not found");
  }

  if (isCloudinaryConfigured() && media.publicId) {
    await cloudinary.uploader.destroy(media.publicId).catch(() => null);
  }
  await media.deleteOne();

  await recordAudit({
    actor: req.user,
    action: "upload.delete",
    targetType: "Media",
    targetId: req.params.id,
    metadata: { publicId: media.publicId },
  });

  res.json({ success: true, message: "Media deleted" });
});
