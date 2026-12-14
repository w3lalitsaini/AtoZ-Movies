"use client";
import { Suspense, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FiMail, FiLock, FiEye, FiEyeOff, FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import toast from "react-hot-toast";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isVerifiedBanner = searchParams.get("verified") === "1";

  const [form, setForm] = useState({ email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNeedsVerification(false);

    const result = await signIn("credentials", {
      email: form.email.trim(),
      password: form.password,
      redirect: false,
    });
    setLoading(false);

    if (result?.error) {
      if (result.error.toLowerCase().includes("verify")) {
        setNeedsVerification(true);
      }
      toast.error(result.error);
    } else {
      toast.success("Welcome back!");
      router.push("/");
    }
  };

  return (
    <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-7 sm:p-8">
      <div className="mb-6">
        <h1 className="text-white font-display font-bold text-2xl uppercase tracking-widest">
          Sign In
        </h1>
        <p className="text-gray-400 text-sm mt-1">Welcome back, movie lover</p>
      </div>

      {isVerifiedBanner && (
        <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-sm flex items-center gap-2 text-xs text-emerald-300">
          <FiCheckCircle size={15} className="shrink-0" />
          <span>Your email is verified. You can sign in now.</span>
        </div>
      )}

      {needsVerification && (
        <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 rounded-sm text-xs text-amber-200 space-y-1.5">
          <div className="flex items-center gap-2 font-semibold">
            <FiAlertCircle size={15} className="shrink-0" />
            <span>Email verification required</span>
          </div>
          <p className="text-amber-200/80">
            Verify your account with a 6-digit OTP before signing in.
          </p>
          <Link
            href={`/auth/verify?email=${encodeURIComponent(form.email.trim())}`}
            className="inline-block text-[#ff4d57] hover:underline font-semibold"
          >
            Verify account now →
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1.5 block">
            Email
          </label>
          <div className="relative">
            <FiMail
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((p) => ({ ...p, email: e.target.value }))
              }
              required
              placeholder="you@example.com"
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#e50914] text-white text-sm pl-10 pr-4 py-3 rounded-sm outline-none transition-colors"
            />
          </div>
        </div>

        <div>
          <label className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1.5 block">
            Password
          </label>
          <div className="relative">
            <FiLock
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type={showPass ? "text" : "password"}
              value={form.password}
              onChange={(e) =>
                setForm((p) => ({ ...p, password: e.target.value }))
              }
              required
              placeholder="••••••••"
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#e50914] text-white text-sm pl-10 pr-10 py-3 rounded-sm outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              aria-label={showPass ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
            >
              {showPass ? <FiEyeOff size={15} /> : <FiEye size={15} />}
            </button>
          </div>
          <div className="flex items-center justify-between mt-2">
            <Link
              href="/auth/verify"
              className="text-gray-400 hover:text-white text-xs transition-colors"
            >
              Verify Account
            </Link>
            <Link
              href="/auth/reset-password"
              className="text-gray-400 hover:text-white text-xs transition-colors"
            >
              Forgot Password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-red w-full text-white font-bold py-3.5 rounded-sm uppercase tracking-wider text-sm disabled:opacity-50"
        >
          {loading ? "Signing In..." : "Sign In"}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#1a1a1a] text-center text-sm text-gray-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/auth/register"
          className="text-[#e50914] hover:underline font-medium"
        >
          Create Account
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-8 text-center text-gray-400 text-sm">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
