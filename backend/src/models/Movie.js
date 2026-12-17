import mongoose from "mongoose";

const MovieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    poster: { type: String, required: true },
    backdrop: { type: String, default: "" },
    gallery: [{ type: String }],
    trailerUrl: { type: String, default: "" },
    releaseYear: { type: Number, required: true },
    duration: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 10 },
    imdbRating: { type: Number, default: 0, min: 0, max: 10 },
    genres: [{ type: String }],
    language: { type: String, default: "Hindi" },
    quality: [{ type: String }],
    category: {
      type: String,
      enum: ["bollywood", "hollywood", "south-hindi", "dual-audio", "web-series"],
      required: true,
    },
    cast: [
      {
        name: { type: String },
        character: { type: String },
        photo: { type: String },
      },
    ],
    director: { type: String, default: "" },
    downloadLinks: [
      {
        quality: { type: String },
        size: { type: String },
        url: { type: String },
      },
    ],
    streamingLinks: [
      {
        provider: { type: String, required: true, trim: true },
        url: { type: String, required: true, trim: true },
        territory: { type: String, default: "IN", trim: true },
        availabilityType: {
          type: String,
          enum: ["subscription", "rent", "buy", "free", "ads"],
          default: "subscription",
        },
        verifiedAt: { type: Date },
        rightsNotes: { type: String, default: "" },
        isActive: { type: Boolean, default: true },
      },
    ],
    mediaType: { type: String, enum: ["movie", "series"], default: "movie" },
    isUpcoming: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    isTopRated: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    status: { type: String, enum: ["active", "inactive"], default: "active" },
    platform: { type: String, default: "" },
    metaTitle: { type: String, default: "" },
    metaDescription: { type: String, default: "" },
    humanApproved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

MovieSchema.index(
  { title: "text", description: "text" },
  { default_language: "none", language_override: "dummy_field" }
);
MovieSchema.index({ category: 1 });
MovieSchema.index({ genres: 1 });
MovieSchema.index({ status: 1, createdAt: -1 });
MovieSchema.index({ status: 1, isTrending: 1, createdAt: -1 });
MovieSchema.index({ status: 1, isFeatured: 1 });
MovieSchema.index({ releaseYear: -1 });
MovieSchema.index({ language: 1 });

const Movie = mongoose.models.Movie || mongoose.model("Movie", MovieSchema);
export default Movie;
