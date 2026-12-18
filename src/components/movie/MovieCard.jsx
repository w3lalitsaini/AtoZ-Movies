import { Link } from "react-router-dom";
import { Star } from "lucide-react";

export default function MovieCard({ movie }) {
  const displayRating =
    typeof movie.rating === "number" && movie.rating > 0
      ? movie.rating.toFixed(1)
      : typeof movie.imdbRating === "number" && movie.imdbRating > 0
      ? movie.imdbRating.toFixed(1)
      : null;

  return (
    <Link
      to={`/movies/${movie.slug}`}
      className="group block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-red-400 dark:hover:border-red-500 rounded-lg overflow-hidden shadow-xs hover:shadow-md transition-all"
    >
      <div className="relative aspect-[2/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
        {movie.poster ? (
          <img
            src={movie.poster}
            alt={movie.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
            No Poster
          </div>
        )}
        {displayRating && (
          <span className="absolute top-2 right-2 inline-flex items-center gap-1 bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white text-xs font-bold px-2 py-0.5 rounded shadow-xs">
            <Star size={11} className="text-amber-500 fill-amber-500" />
            {displayRating}
          </span>
        )}
        {movie.quality?.[0] && (
          <span className="absolute top-2 left-2 bg-red-600 text-white text-[10px] font-bold uppercase px-1.5 py-0.5 rounded">
            {movie.quality[0]}
          </span>
        )}
      </div>

      <div className="p-2.5 sm:p-3">
        <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-red-600 truncate transition-colors">
          {movie.title}
        </h3>
        <div className="mt-1 flex items-center justify-between text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <span>{movie.releaseYear || "—"}</span>
          <span className="capitalize truncate ml-1">{movie.category?.replace(/-/g, " ")}</span>
        </div>
      </div>
    </Link>
  );
}
