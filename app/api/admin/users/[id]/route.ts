import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import User from "@/models/User";
import Review from "@/models/Review";
import WatchHistory from "@/models/WatchHistory";
import Notification from "@/models/Notification";
import BlogComment from "@/models/BlogComment";
import { canAssignRole, requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { recordAuditLog } from "@/services/audit.service";
import { recalculateMovieRating } from "@/services/review.service";

const updateUserSchema = z.object({
  isBanned: z.boolean().optional(),
  banReason: z.string().trim().max(300).optional(),
  role: z.enum(["user", "moderator", "admin", "owner"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid user ID" },
        { status: 400 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = updateUserSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid update payload",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const targetUser = await User.findById(id).select("-password");
    if (!targetUser) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (
      targetUser.role === "owner" &&
      auth.session.user.role !== "owner"
    ) {
      return NextResponse.json(
        { success: false, error: "Only an owner can modify another owner" },
        { status: 403 }
      );
    }

    if (parsed.data.role !== undefined) {
      if (!canAssignRole(auth.session.user.role, parsed.data.role)) {
        return NextResponse.json(
          {
            success: false,
            error: "You do not have permission to assign this role",
          },
          { status: 403 }
        );
      }
      targetUser.role = parsed.data.role;
    }

    if (parsed.data.isBanned !== undefined) {
      if (targetUser._id.toString() === auth.session.user.id) {
        return NextResponse.json(
          { success: false, error: "You cannot ban your own account" },
          { status: 400 }
        );
      }
      targetUser.isBanned = parsed.data.isBanned;
      if (!parsed.data.isBanned) {
        targetUser.banReason = "";
      }
    }

    if (parsed.data.banReason !== undefined) {
      targetUser.banReason = parsed.data.banReason;
    }

    await targetUser.save();

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "user.moderate",
      targetType: "User",
      targetId: targetUser._id.toString(),
      metadata: parsed.data,
      ip: getClientIp(req),
    });

    return NextResponse.json({
      success: true,
      user: {
        _id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        isBanned: targetUser.isBanned,
        banReason: targetUser.banReason,
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update user" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { id } = await context.params;
    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid user ID" },
        { status: 400 }
      );
    }

    if (id === auth.session.user.id) {
      return NextResponse.json(
        { success: false, error: "Cannot delete your own admin account here" },
        { status: 400 }
      );
    }

    await connectDB();
    const target = await User.findById(id).select("role email");
    if (!target) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    if (target.role === "owner" && auth.session.user.role !== "owner") {
      return NextResponse.json(
        { success: false, error: "Only an owner can delete an owner account" },
        { status: 403 }
      );
    }

    const userReviews = await Review.find({ user: id }).select("movie").lean();
    const affectedMovies = [
      ...new Set(userReviews.map((r) => r.movie.toString())),
    ];

    await User.findByIdAndDelete(id);
    await Promise.all([
      Review.deleteMany({ user: id }),
      BlogComment.deleteMany({ user: id }),
      WatchHistory.deleteMany({ user: id }),
      Notification.deleteMany({ user: id }),
    ]);
    await Promise.all(
      affectedMovies.map((movieId) => recalculateMovieRating(movieId))
    );

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "user.delete",
      targetType: "User",
      targetId: id,
      metadata: { deletedEmail: target.email },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to delete user" },
      { status: 500 }
    );
  }
}
