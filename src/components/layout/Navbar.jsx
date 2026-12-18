import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Search,
  User,
  LogOut,
  Bookmark,
  Heart,
  Settings,
  Menu,
  X,
  ChevronDown,
  Sun,
  Moon,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useThemeStore } from "../../store/themeStore";
import { MOVIE_CATEGORIES } from "../../constants/categories";
import InstallAppButton from "../common/InstallAppButton";

export default function Navbar() {
  const { user, logout } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const routeKey = location.pathname + location.search;
  const [prevRouteKey, setPrevRouteKey] = useState(routeKey);

  if (prevRouteKey !== routeKey) {
    setPrevRouteKey(routeKey);
    setUserMenuOpen(false);
    setMobileOpen(false);
  }

  useEffect(() => {
    const handleOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setUserMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  if (location.pathname.startsWith("/admin")) return null;

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/movies?q=${encodeURIComponent(q)}`);
      setSearchQuery("");
    }
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3 sm:gap-4">
        <Link to="/" className="shrink-0 flex items-center font-display font-bold text-xl sm:text-2xl tracking-wide">
          <span className="text-slate-900 dark:text-white uppercase">ATOZ</span>
          <span className="bg-red-600 text-white px-2 py-0.5 ml-1 rounded-sm uppercase">
            MOVIES
          </span>
        </Link>

        {/* Desktop Search */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-md mx-auto">
          <div className="flex w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus-within:border-red-500 focus-within:bg-white dark:focus-within:bg-slate-900 rounded-md overflow-hidden transition-colors">
            <span className="flex items-center pl-3 text-slate-400">
              <Search size={16} />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies, actors, directors..."
              className="flex-1 bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 outline-none"
            />
            <button
              type="submit"
              className="px-3.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 border-l border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            >
              Search
            </button>
          </div>
        </form>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-700 dark:text-slate-200">
          <Link to="/movies" className="hover:text-red-600 transition-colors">
            Movies
          </Link>
          {MOVIE_CATEGORIES.slice(0, 3).map((cat) => (
            <Link
              key={cat.slug}
              to={`/movies?category=${cat.slug}`}
              className="hover:text-red-600 transition-colors"
            >
              {cat.label}
            </Link>
          ))}
          <Link to="/blog" className="hover:text-red-600 transition-colors">
            Blog
          </Link>
        </nav>

        {/* Theme, Install (desktop only), Auth / Profile */}
        <div className="ml-auto lg:ml-2 flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="w-9 h-9 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition-colors"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          <InstallAppButton className="hidden md:inline-flex" />
          {user ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:text-red-600 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold">
                  {user.name?.charAt(0).toUpperCase()}
                </div>
                <span className="hidden sm:inline">{user.name?.split(" ")[0]}</span>
                <ChevronDown size={14} />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md shadow-lg py-1 z-50">
                  <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-red-600"
                  >
                    <User size={15} /> Profile
                  </Link>
                  <Link
                    to="/profile?tab=watchlist"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-red-600"
                  >
                    <Bookmark size={15} /> Watchlist
                  </Link>
                  <Link
                    to="/profile?tab=favorites"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-red-600"
                  >
                    <Heart size={15} /> Favorites
                  </Link>
                  {["admin", "owner", "moderator"].includes(user.role) && (
                    <Link
                      to="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-slate-800"
                    >
                      <Settings size={15} /> Admin Dashboard
                    </Link>
                  )}
                  <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-red-600"
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/auth/login"
                className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-red-600 px-2.5 py-1.5"
              >
                Sign In
              </Link>
              <Link
                to="/auth/register"
                className="btn-primary text-xs sm:text-sm font-semibold px-3 sm:px-4 py-2 rounded-md"
              >
                Join Free
              </Link>
            </div>
          )}

          <button
            type="button"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden p-1.5 text-slate-700 dark:text-slate-200 hover:text-red-600"
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="flex bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies..."
              className="flex-1 bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-slate-100 outline-none"
            />
            <button type="submit" className="px-3 text-sm font-semibold text-red-600">
              Go
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2 text-sm font-medium text-slate-700 dark:text-slate-200">
            <Link to="/movies" className="p-2.5 rounded bg-slate-50 dark:bg-slate-800 hover:text-red-600">
              All Movies
            </Link>
            <Link to="/blog" className="p-2.5 rounded bg-slate-50 dark:bg-slate-800 hover:text-red-600">
              Blog
            </Link>
            {MOVIE_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                to={`/movies?category=${cat.slug}`}
                className="p-2.5 rounded bg-slate-50 dark:bg-slate-800 hover:text-red-600"
              >
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
