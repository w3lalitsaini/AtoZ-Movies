import { Link } from "react-router-dom";
import { Film } from "lucide-react";
import { useDocumentMeta } from "../utils/seo";

export default function NotFoundPage() {
  useDocumentMeta({
    title: "404 — Page Not Found | AtoZ Movies",
    noIndex: true,
  });
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
      <div className="w-14 h-14 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-4">
        <Film size={26} />
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-bold uppercase text-slate-900 dark:text-white">
        404 — Page Not Found
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-md">
        The movie, article, or page you are looking for does not exist or has been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="btn-primary px-5 py-2.5 rounded-md text-sm font-semibold">
          Go Home
        </Link>
        <Link
          to="/movies"
          className="px-5 py-2.5 rounded-md text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Browse Movies
        </Link>
      </div>
    </div>
  );
}
