import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/security/rbac";
import {
  CollectionError,
  getUserCollections,
  toggleUserCollectionItem,
} from "@/services/user-collection.service";

export async function GET() {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const collections = await getUserCollections(auth.session.user.id);
    return NextResponse.json({ success: true, ...collections });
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

export async function POST(req: NextRequest) {
  const auth = await requireSession();
  if (auth.error) return auth.error;

  try {
    const body = await req.json().catch(() => null);
    const movieId = typeof body?.movieId === "string" ? body.movieId : "";
    const collectionType =
      body?.type === "favorite" || body?.type === "favorites"
        ? "favorites"
        : "watchlist";

    const result = await toggleUserCollectionItem(
      auth.session.user.id,
      movieId,
      collectionType
    );

    return NextResponse.json({
      success: true,
      ...result,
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
