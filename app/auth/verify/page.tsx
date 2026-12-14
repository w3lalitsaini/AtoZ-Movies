"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { FiMail, FiKey, FiRefreshCw, FiCheckCircle } from "react-icons/fi";
import toast from "react-hot-toast";

function VerifyAccountContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [codeSent, setCodeSent] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSendOtp = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      toast.error("Please enter your email address first");
      return;
    }

    setSending(true);
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, purpose: "verify" }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Verification code sent to your email!");
        setCodeSent(true);
        setCooldown(60);
      } else {
        toast.error(data.error || "Failed to send verification code");
      }
    } catch {
      toast.error("Network error while sending verification code");
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !/^\d{6}$/.test(otp.trim())) {
      toast.error("Enter your email and the 6-digit verification code");
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: otp.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Account verified! You can now sign in.");
        router.push("/auth/login?verified=1");
      } else {
        toast.error(data.error || "Verification failed");
      }
    } catch {
      toast.error("Something went wrong during verification");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-7 sm:p-8">
      <div className="mb-6">
        <h1 className="text-white font-display font-bold text-2xl uppercase tracking-widest">
          Verify Account
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          Verify your email with a 6-digit OTP to activate sign-in.
        </p>
      </div>

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1.5 block">
            Email Address
          </label>
          <div className="relative">
            <FiMail
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#e50914] text-white text-sm pl-10 pr-4 py-3 rounded-sm outline-none transition-colors"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSendOtp}
            disabled={sending || cooldown > 0}
            className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-sm bg-white/10 hover:bg-white/15 disabled:opacity-50 text-white border border-white/10 transition-colors"
          >
            <FiRefreshCw size={13} className={sending ? "animate-spin" : ""} />
            {sending
              ? "Sending..."
              : cooldown > 0
              ? `Resend in ${cooldown}s`
              : codeSent
              ? "Resend Code"
              : "Send Verification Code"}
          </button>
          {codeSent && (
            <span className="text-[11px] text-emerald-400">
              Code valid for 5 minutes
            </span>
          )}
        </div>

        <div>
          <label className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1.5 block">
            6-Digit Verification Code
          </label>
          <div className="relative">
            <FiKey
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
            />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              placeholder="000000"
              className="w-full bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#e50914] text-white font-mono tracking-[0.4em] text-center text-lg pl-10 pr-4 py-3 rounded-sm outline-none transition-colors"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={verifying}
          className="btn-red w-full text-white font-bold py-3.5 rounded-sm uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <FiCheckCircle size={16} />
          {verifying ? "Verifying..." : "Verify Account"}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-[#1a1a1a] text-center text-sm text-gray-400">
        Already verified?{" "}
        <Link
          href="/auth/login"
          className="text-[#e50914] hover:underline font-medium"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}

export default function VerifyAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-8 text-center text-gray-400 text-sm">
          Loading verification...
        </div>
      }
    >
      <VerifyAccountContent />
    </Suspense>
  );
}
