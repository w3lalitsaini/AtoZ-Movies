import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import connectDB from "@/lib/db";
import Review from "@/models/Review";
import Notification from "@/models/Notification";
import { requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { recalculateMovieRating } from "@/services/review.service";
import { recordAuditLog } from "@/services/audit.service";

const moderateSchema = z.object({
  id: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid review ID"),
  decision: z.enum(["approved", "rejected"]),
  moderationReason: z.string().trim().max(300).optional().default(""),
});

export async function GET(req: NextRequest) {
  const auth = await requireRole(["moderator", "admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("status");

    const query: Record<string, unknown> = {};
    if (filter === "pending") {
      query.isApproved = false;
      query.status = { $ne: "rejected" };
    } else if (filter === "approved") {
      query.isApproved = true;
    } else if (filter === "rejected") {
      query.status = "rejected";
    } else if (filter === "reported") {
      query["reports.0"] = { $exists: true };
    }

    const reviews = await Review.find(query)
      .populate("user", "name email avatar")
      .populate("movie", "title slug")
      .sort("-createdAt")
      .limit(200)
      .lean();

    return NextResponse.json({ success: true, reviews });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireRole(["moderator", "admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const raw = await req.json().catch(() => null);
    const parsed = moderateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid moderation request",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const review = await Review.findById(parsed.data.id);
    if (!review) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    review.status = parsed.data.decision;
    review.isApproved = parsed.data.decision === "approved";
    review.moderationReason = parsed.data.moderationReason;
    review.moderatedBy = new mongoose.Types.ObjectId(auth.session.user.id);
    await review.save();

    await recalculateMovieRating(review.movie);

    await Notification.create({
      user: review.user,
      type: "moderation",
      title:
        parsed.data.decision === "approved"
          ? "Review Approved"
          : "Review Not Approved",
      message:
        parsed.data.decision === "approved"
          ? "Your movie review has been approved and published."
          : `Your movie review was not approved.${
              parsed.data.moderationReason
                ? ` Reason: ${parsed.data.moderationReason}`
                : ""
            }`,
    });

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: `review.${parsed.data.decision}`,
      targetType: "Review",
      targetId: review._id.toString(),
      metadata: {
        movieId: review.movie.toString(),
        reason: parsed.data.moderationReason,
      },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, review });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to moderate review" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireRole(["moderator", "admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id || !mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, error: "Invalid review ID" },
        { status: 400 }
      );
    }

    await connectDB();
    const review = await Review.findByIdAndDelete(id);
    if (!review) {
      return NextResponse.json(
        { success: false, error: "Review not found" },
        { status: 404 }
      );
    }

    await recalculateMovieRating(review.movie);

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "review.delete",
      targetType: "Review",
      targetId: id,
      metadata: { movieId: review.movie.toString() },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to delete review" },
      { status: 500 }
    );
  }
}
