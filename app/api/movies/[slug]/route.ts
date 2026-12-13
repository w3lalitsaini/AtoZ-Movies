import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import { authOptions } from "@/lib/auth";
import { hasRequiredRole, requireRole } from "@/lib/security/rbac";
import { getClientIp } from "@/lib/security/rate-limit";
import { isSafeExternalUrl } from "@/lib/security/url";
import { movieUpdateSchema } from "@/schemas/movie.schema";
import { recordAuditLog } from "@/services/audit.service";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await connectDB();

    const session = await getServerSession(authOptions);
    const isAdminOrMod = hasRequiredRole(session?.user?.role, [
      "admin",
      "owner",
      "moderator",
    ]);

    const movieDoc = isAdminOrMod
      ? await Movie.findOne({ slug }).select("-downloadLinks").lean()
      : await Movie.findOneAndUpdate(
          { slug, status: "active" },
          { $inc: { views: 1 } },
          { new: true }
        )
          .select("-downloadLinks")
          .lean();

    if (!movieDoc) {
      return NextResponse.json(
        { success: false, error: "Movie not found" },
        { status: 404 }
      );
    }

    const movie = {
      ...movieDoc,
      streamingLinks: (movieDoc.streamingLinks || []).filter(
        (link) => link.isActive && isSafeExternalUrl(link.url)
      ),
    };

    return NextResponse.json({ success: true, movie });
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { slug } = await context.params;
    const raw = await req.json().catch(() => null);
    const parsed = movieUpdateSchema.safeParse(raw);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid movie update",
        },
        { status: 400 }
      );
    }

    await connectDB();

    const movie = await Movie.findOneAndUpdate(
      { slug },
      { $set: parsed.data },
      { returnDocument: "after" }
    );

    if (!movie) {
      return NextResponse.json(
        { success: false, error: "Movie not found" },
        { status: 404 }
      );
    }

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "movie.update",
      targetType: "Movie",
      targetId: movie._id.toString(),
      metadata: { slug: movie.slug },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, movie });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to update movie" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  try {
    const { slug } = await context.params;
    await connectDB();

    const deleted = await Movie.findOneAndDelete({ slug });
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Movie not found" },
        { status: 404 }
      );
    }

    await recordAuditLog({
      actorId: auth.session.user.id,
      actorEmail: auth.session.user.email,
      actorRole: auth.session.user.role,
      action: "movie.delete",
      targetType: "Movie",
      targetId: deleted._id.toString(),
      metadata: { title: deleted.title, slug: deleted.slug },
      ip: getClientIp(req),
    });

    return NextResponse.json({ success: true, message: "Movie deleted" });
  } catch {
    return NextResponse.json(
      { success: false, error: "Failed to delete movie" },
      { status: 500 }
    );
  }
}
