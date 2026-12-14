"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiMail,
  FiKey,
  FiArrowRight,
  FiLock,
  FiEyeOff,
  FiEye,
  FiRefreshCw,
} from "react-icons/fi";
import toast from "react-hot-toast";
import PasswordStrengthMeter, {
  evaluatePasswordStrength,
} from "@/components/auth/PasswordStrengthMeter";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [step, setStep] = useState<"EMAIL" | "RESET">("EMAIL");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const strength = evaluatePasswordStrength(newPassword);

  const sendResetOtp = async () => {
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: email.trim(),
        purpose: "reset-password",
      }),
    });
    return res.json();
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Please enter your email");

    setLoading(true);
    try {
      const data = await sendResetOtp();
      if (data.success) {
        toast.success("Verification code sent to your email!");
        setStep("RESET");
        setCooldown(60);
      } else {
        toast.error(data.error || "Failed to send verification code");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      const data = await sendResetOtp();
      if (data.success) {
        toast.success("New verification code sent!");
        setCooldown(60);
      } else {
        toast.error(data.error || "Failed to resend verification code");
      }
    } catch {
      toast.error("Failed to resend verification code");
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      return toast.error("Please enter the 6-digit verification code");
    }
    if (!strength.isValid) {
      return toast.error("Please choose a stronger password");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Password reset successfully!");
        router.push("/auth/login");
      } else {
        toast.error(data.error || "Failed to reset password");
      }
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-7 sm:p-8">
      <div className="mb-6">
        <h1 className="text-white font-display font-bold text-2xl uppercase tracking-widest">
          Reset Password
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          {step === "EMAIL"
            ? "Request a 6-digit code to reset your password"
            : `Enter the code sent to ${email}`}
        </p>
      </div>

      {step === "EMAIL" ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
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

          <button
            type="submit"
            disabled={loading}
            className="btn-red w-full text-white font-bold py-3.5 rounded-sm uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Sending Code..." : "Send Reset Code"}
            {!loading && <FiArrowRight size={15} />}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4">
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
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
                placeholder="000000"
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#e50914] text-white font-mono tracking-[0.4em] text-center text-lg pl-10 pr-4 py-3 rounded-sm outline-none transition-colors"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={cooldown > 0 || resending}
              className="inline-flex items-center gap-1.5 text-gray-300 hover:text-white disabled:opacity-50"
            >
              <FiRefreshCw
                size={12}
                className={resending ? "animate-spin" : ""}
              />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
            </button>
            <button
              type="button"
              onClick={() => setStep("EMAIL")}
              className="text-gray-400 hover:text-white"
            >
              Change Email
            </button>
          </div>

          <div>
            <label className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1.5 block">
              New Password
            </label>
            <div className="relative">
              <FiLock
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type={showPass ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                placeholder="Min 8 chars, A-Z, a-z, 0-9 or symbol"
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
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <button
            type="submit"
            disabled={loading || (newPassword.length > 0 && !strength.isValid)}
            className="btn-red w-full text-white font-bold py-3.5 rounded-sm uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Resetting..." : "Reset Password"}
            {!loading && <FiArrowRight size={15} />}
          </button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#1a1a1a] text-center text-sm text-gray-400">
        Remember your password?{" "}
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
