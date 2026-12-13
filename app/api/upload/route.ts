import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Media from "@/models/Media";
import { requireRole } from "@/lib/security/rbac";
import { isSafeExternalUrl } from "@/lib/security/url";

cloudinary.config({
  cloud_name:
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ||
    process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner", "moderator"]);
  if (auth.error) return auth.error;

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const url = formData.get("url");

    const uploadFile = file instanceof File ? file : null;
    const uploadUrl = typeof url === "string" ? url.trim() : "";

    if (!uploadFile && !uploadUrl) {
      return NextResponse.json(
        { success: false, error: "No file or URL provided" },
        { status: 400 }
      );
    }

    if (uploadFile) {
      if (!ALLOWED_MIME_TYPES.has(uploadFile.type)) {
        return NextResponse.json(
          {
            success: false,
            error: "Unsupported file type. Allowed: JPEG, PNG, WebP, GIF, AVIF.",
          },
          { status: 400 }
        );
      }
      if (uploadFile.size <= 0 || uploadFile.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          {
            success: false,
            error: "File size must be between 1 byte and 5 MB.",
          },
          { status: 400 }
        );
      }
    } else if (!isSafeExternalUrl(uploadUrl)) {
      return NextResponse.json(
        { success: false, error: "Invalid or unsafe media URL" },
        { status: 400 }
      );
    }

    await connectDB();
    let result: UploadApiResponse;

    if (uploadFile) {
      const bytes = await uploadFile.arrayBuffer();
      const buffer = Buffer.from(bytes);

      result = await new Promise<UploadApiResponse>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            { folder: "atoz-movies", resource_type: "image" },
            (error, uploadResult) => {
              if (error || !uploadResult) reject(error || new Error("Upload failed"));
              else resolve(uploadResult);
            }
          )
          .end(buffer);
      });
    } else {
      result = await cloudinary.uploader.upload(uploadUrl, {
        folder: "atoz-movies",
        resource_type: "image",
      });
    }

    const newMedia = await Media.create({
      url: result.secure_url,
      name: uploadFile
        ? uploadFile.name
        : uploadUrl.split("/").pop()?.split("?")[0] || "upload.jpg",
      size: result.bytes,
      publicId: result.public_id,
      format: result.format,
    });

    return NextResponse.json({ success: true, media: newMedia });
  } catch {
    return NextResponse.json(
      { success: false, error: "Media upload failed" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const auth = await requireRole(["admin", "owner", "moderator"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const items = await Media.find().sort({ createdAt: -1 }).limit(200).lean();

    const formatted = items.map((m) => ({
      _id: m._id,
      url: m.url,
      name: m.name,
      size:
        m.size > 1024 * 1024
          ? (m.size / (1024 * 1024)).toFixed(2) + " MB"
          : Math.round(m.size / 1024) + " KB",
      uploadedAt: m.createdAt
        ? new Date(m.createdAt).toISOString().split("T")[0]
        : "N/A",
      publicId: m.publicId,
    }));

    return NextResponse.json({ success: true, media: formatted });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const id = body?.id;
    if (typeof id !== "string" || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid media ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const media = await Media.findById(id);
    if (!media) {
      return NextResponse.json(
        { success: false, error: "Media not found" },
        { status: 404 }
      );
    }

    await cloudinary.uploader.destroy(media.publicId);
    await Media.findByIdAndDelete(id);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
