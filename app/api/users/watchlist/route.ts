import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/security/rbac";
import {
  CollectionError,
  toggleUserCollectionItem,
} from "@/services/user-collection.service";

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const movieId = typeof body?.movieId === "string" ? body.movieId : "";

    const result = await toggleUserCollectionItem(
      auth.session.user.id,
      movieId,
      "watchlist"
    );

    return NextResponse.json({
      success: true,
      added: result.added,
      watchlist: result.watchlist,
    });
  } catch (error) {
    if (error instanceof CollectionError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
