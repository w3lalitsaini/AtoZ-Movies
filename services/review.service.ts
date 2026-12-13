import mongoose from "mongoose";
import Movie from "@/models/Movie";
import Review from "@/models/Review";

export async function recalculateMovieRating(
  movieId: string | mongoose.Types.ObjectId
): Promise<{ avgRating: number; reviewCount: number }> {
  const objectId =
    typeof movieId === "string" ? new mongoose.Types.ObjectId(movieId) : movieId;

  const stats = await Review.aggregate([
    { $match: { movie: objectId, isApproved: true } },
    {
      $group: {
        _id: "$movie",
        avgRating: { $avg: "$rating" },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const avgRating =
    stats.length > 0 ? Math.round((stats[0].avgRating || 0) * 10) / 10 : 0;
  const reviewCount = stats.length > 0 ? stats[0].reviewCount : 0;

  await Movie.findByIdAndUpdate(objectId, {
    rating: avgRating,
    reviewCount,
  });

  return { avgRating, reviewCount };
}
