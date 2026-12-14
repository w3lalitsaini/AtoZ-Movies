"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiArrowLeft, FiShield } from "react-icons/fi";

const AUTH_TABS = [
  { href: "/auth/login", label: "Sign In" },
  { href: "/auth/register", label: "Register" },
  { href: "/auth/verify", label: "Verify OTP" },
  { href: "/auth/reset-password", label: "Reset" },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen pt-[88px] pb-14 px-4 bg-[radial-gradient(ellipse_at_top,_rgba(229,9,20,0.12),_transparent_55%)] bg-[#080808] flex flex-col items-center justify-center">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-0 font-display font-bold text-3xl tracking-wider mb-4"
          >
            <span className="text-white uppercase">ATOZ</span>
            <span className="bg-[#e50914] text-white px-2 py-0.5 uppercase tracking-wider">
              MOVIES
            </span>
          </Link>

          {/* Auth Mode Navigation */}
          <nav
            aria-label="Authentication navigation"
            className="grid grid-cols-4 gap-1 bg-[#111] border border-[#1f1f1f] p-1 rounded-sm"
          >
            {AUTH_TABS.map((tab) => {
              const active = pathname === tab.href;
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`text-[11px] sm:text-xs font-semibold py-2 px-1 rounded-sm text-center transition-colors ${
                    active
                      ? "bg-[#e50914] text-white"
                      : "text-gray-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Auth Card Content */}
        {children}

        {/* Footer */}
        <div className="mt-6 flex items-center justify-between text-xs text-gray-500">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-gray-300 transition-colors"
          >
            <FiArrowLeft size={13} />
            Back to Home
          </Link>
          <span className="inline-flex items-center gap-1 text-gray-500">
            <FiShield size={12} className="text-[#e50914]" />
            OTP &amp; Session Protected
          </span>
        </div>
      </div>
    </div>
  );
}
