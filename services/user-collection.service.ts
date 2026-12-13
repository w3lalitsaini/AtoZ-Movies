import mongoose from "mongoose";
import connectDB from "@/lib/db";
import Movie from "@/models/Movie";
import User from "@/models/User";

export type CollectionType = "watchlist" | "favorites";

export class CollectionError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function getUserCollections(userId: string) {
  await connectDB();
  const user = await User.findById(userId)
    .select("watchlist favorites")
    .populate({
      path: "watchlist",
      match: { status: "active" },
      select:
        "title slug poster releaseYear rating imdbRating genres category language quality",
    })
    .populate({
      path: "favorites",
      match: { status: "active" },
      select:
        "title slug poster releaseYear rating imdbRating genres category language quality",
    })
    .lean();

  if (!user) {
    throw new CollectionError("User not found", 404);
  }

  return {
    watchlist: user.watchlist || [],
    favorites: user.favorites || [],
  };
}

export async function toggleUserCollectionItem(
  userId: string,
  movieId: string,
  collectionType: CollectionType
) {
  if (!mongoose.isValidObjectId(movieId)) {
    throw new CollectionError("Invalid movie ID", 400);
  }

  await connectDB();

  const movieExists = await Movie.exists({ _id: movieId, status: "active" });
  if (!movieExists) {
    throw new CollectionError("Movie not found", 404);
  }

  const user = await User.findById(userId).select("watchlist favorites");
  if (!user) {
    throw new CollectionError("User not found", 404);
  }

  const list = collectionType === "favorites" ? user.favorites : user.watchlist;
  const alreadySaved = list.some((id) => id.toString() === movieId);
  const objectId = new mongoose.Types.ObjectId(movieId);

  if (alreadySaved) {
    await User.updateOne(
      { _id: userId },
      { $pull: { [collectionType]: objectId } }
    );
  } else {
    await User.updateOne(
      { _id: userId },
      { $addToSet: { [collectionType]: objectId } }
    );
  }

  const updated = await User.findById(userId)
    .select("watchlist favorites")
    .lean();

  return {
    added: !alreadySaved,
    watchlist: updated?.watchlist || [],
    favorites: updated?.favorites || [],
  };
}
