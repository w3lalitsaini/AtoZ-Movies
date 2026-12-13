import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import Category from "@/models/Category";
import Movie from "@/models/Movie";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { isSafeExternalUrl } from "@/lib/security/url";
import { recordAuditLog } from "@/services/audit.service";

const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(60),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Invalid slug")
    .optional(),
  description: z.string().trim().max(400).optional().default(""),
  image: z
    .string()
    .trim()
    .refine((v) => v === "" || isSafeExternalUrl(v), "Invalid image URL")
    .optional()
    .default(""),
  isActive: z.boolean().optional().default(true),
  order: z.coerce.number().int().min(0).max(1000).optional().default(0),
});

const updateCategorySchema = createCategorySchema.partial().extend({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid ID"),
});

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const [categories, movieCounts] = await Promise.all([
      Category.find().sort({ order: 1, name: 1 }).lean(),
      Movie.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    ]);

    const countMap = new Map<string, number>();
    for (const row of movieCounts) {
      if (row._id) countMap.set(row._id, row.count);
    }

    const enriched = categories.map((cat) => ({
      ...cat,
      movieCount: countMap.get(cat.slug) ?? 0,
    }));

    return NextResponse.json({ success: true, categories: enriched });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to load categories" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = createCategorySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid category data",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const slug =
      parsed.data.slug ||
      parsed.data.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const category = await Category.create({ ...parsed.data, slug });

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "category.create",
      targetType: "Category",
      targetId: category._id.toString(),
      metadata: { name: category.name, slug: category.slug },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, category }, { status: 201 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to create category" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = updateCategorySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid category update",
        },
        { status: 400 }
      );
    }

    const { id, ...fields } = parsed.data;
    await connectDB();
    const category = await Category.findByIdAndUpdate(
      id,
      { $set: fields },
      { new: true }
    );

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "category.update",
      targetType: "Category",
      targetId: category._id.toString(),
      metadata: { name: category.name },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, category });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update category" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid category ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "category.delete",
      targetType: "Category",
      targetId: deleted._id.toString(),
      metadata: { name: deleted.name },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
