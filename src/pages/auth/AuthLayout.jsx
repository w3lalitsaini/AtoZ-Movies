import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";

const TABS = [
  { to: "/auth/login", label: "Sign In" },
  { to: "/auth/register", label: "Register" },
  { to: "/auth/verify", label: "Verify OTP" },
  { to: "/auth/reset-password", label: "Reset" },
];

export default function AuthLayout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-[82vh] bg-slate-50 dark:bg-slate-950 py-10 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <Link
            to="/"
            className="inline-flex items-center font-display font-bold text-3xl tracking-wide mb-4"
          >
            <span className="text-slate-900 dark:text-white uppercase">ATOZ</span>
            <span className="bg-red-600 text-white px-2 py-0.5 ml-1 rounded-sm uppercase">
              MOVIES
            </span>
          </Link>

          <nav className="grid grid-cols-4 gap-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-lg shadow-xs">
            {TABS.map((t) => {
              const active = pathname === t.to;
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className={`text-xs font-semibold py-2 rounded-md text-center transition-colors ${
                    active
                      ? "bg-red-600 text-white"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm">
          <Outlet />
        </div>

        <div className="mt-5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <Link to="/" className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white">
            <ArrowLeft size={13} /> Back to Home
          </Link>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck size={13} className="text-red-600" />
            HTTP-Only JWT &amp; OTP Secured
          </span>
        </div>
      </div>
    </div>
  );
}
