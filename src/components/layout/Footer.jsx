import { Link, useLocation } from "react-router-dom";
import { MOVIE_CATEGORIES } from "../../constants/categories";

export default function Footer() {
  const location = useLocation();
  if (location.pathname.startsWith("/admin")) return null;

  return (
    <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <Link to="/" className="inline-flex items-center font-display font-bold text-2xl tracking-wide mb-3">
            <span className="text-slate-900 dark:text-white uppercase">ATOZ</span>
            <span className="bg-red-600 text-white px-2 py-0.5 ml-1 rounded-sm uppercase">
              MOVIES
            </span>
          </Link>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Discover Bollywood, Hollywood, South Hindi Dubbed movies and web series with official trailers, user reviews, and authorized streaming links.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3">
            Categories
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            {MOVIE_CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to={`/movies?category=${c.slug}`} className="hover:text-red-600">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3">
            Explore
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li><Link to="/movies?trending=true" className="hover:text-red-600">Trending Movies</Link></li>
            <li><Link to="/movies?topRated=true" className="hover:text-red-600">Top Rated</Link></li>
            <li><Link to="/blog" className="hover:text-red-600">Editorial Blog</Link></li>
            <li><Link to="/profile" className="hover:text-red-600">My Account</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 mb-3">
            Account &amp; Legal
          </h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li><Link to="/auth/login" className="hover:text-red-600">Sign In</Link></li>
            <li><Link to="/auth/register" className="hover:text-red-600">Create Account</Link></li>
            <li><Link to="/auth/verify" className="hover:text-red-600">Verify OTP</Link></li>
            <li><Link to="/auth/reset-password" className="hover:text-red-600">Reset Password</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100 dark:border-slate-800 py-5 text-center text-xs text-slate-500 dark:text-slate-400">
        © {new Date().getFullYear()} AtoZ Movies. All rights reserved.
      </div>
    </footer>
  );
}
