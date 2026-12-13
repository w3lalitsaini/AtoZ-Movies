import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Notification from "@/models/Notification";
import { requireSession } from "@/lib/security/rbac";
import { parsePaginationParams } from "@/schemas/common.schema";

export async function GET(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const { page, limit, skip } = parsePaginationParams(searchParams, 15, 50);

    const [notifications, unreadCount, total] = await Promise.all([
      Notification.find({ user: auth.session.user.id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({
        user: auth.session.user.id,
        isRead: false,
      }),
      Notification.countDocuments({ user: auth.session.user.id }),
    ]);

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount,
      total,
      page,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    await connectDB();

    if (body?.markAllRead) {
      await Notification.updateMany(
        { user: auth.session.user.id, isRead: false },
        { $set: { isRead: true } }
      );
      return NextResponse.json({ success: true });
    }

    const id = typeof body?.id === "string" ? body.id : "";
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid notification ID" },
        { status: 400 }
      );
    }

    await Notification.updateOne(
      { _id: id, user: auth.session.user.id },
      { $set: { isRead: true } }
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
