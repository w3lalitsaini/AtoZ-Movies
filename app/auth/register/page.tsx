"use client";
import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiMail,
  FiKey,
  FiArrowRight,
  FiUser,
  FiLock,
  FiEyeOff,
  FiEye,
  FiRefreshCw,
} from "react-icons/fi";
import toast from "react-hot-toast";
import PasswordStrengthMeter, {
  evaluatePasswordStrength,
} from "@/components/auth/PasswordStrengthMeter";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [showPass, setShowPass] = useState(false);
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"FORM" | "OTP">("FORM");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const strength = evaluatePasswordStrength(form.password);

  const sendRegisterOtp = async () => {
    const res = await fetch("/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.email.trim(),
        purpose: "register",
        password: form.password,
      }),
    });
    return res.json();
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      return toast.error("Please fill all fields");
    }
    if (!strength.isValid) {
      return toast.error(
        "Please create a stronger password before requesting a verification code"
      );
    }

    setLoading(true);
    try {
      const data = await sendRegisterOtp();
      if (data.success) {
        toast.success("Verification code sent to your email!");
        setStep("OTP");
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
      const data = await sendRegisterOtp();
      if (data.success) {
        toast.success("New verification code sent!");
        setCooldown(60);
      } else {
        toast.error(data.error || "Failed to resend code");
      }
    } catch {
      toast.error("Failed to resend verification code");
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtpAndRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      return toast.error("Please enter the 6-digit verification code");
    }

    setLoading(true);
    try {
      const res = await fetch("/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          otp: otp.trim(),
        }),
      });
      const data = await res.json();

      if (data.success) {
        const result = await signIn("credentials", {
          email: form.email.trim(),
          password: form.password,
          redirect: false,
        });

        if (result?.error) {
          toast.success("Account verified! Please sign in.");
          router.push("/auth/login?verified=1");
        } else {
          toast.success("Account created successfully!");
          router.push("/");
        }
      } else {
        toast.error(data.error || "Failed to register");
      }
    } catch {
      toast.error("Something went wrong during registration");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#111] border border-[#1a1a1a] rounded-sm p-7 sm:p-8">
      <div className="mb-6">
        <h1 className="text-white font-display font-bold text-2xl uppercase tracking-widest">
          Create Account
        </h1>
        <p className="text-gray-400 text-sm mt-1">
          {step === "FORM"
            ? "Join AtoZ Movies to save favorites & write reviews"
            : `Enter the 6-digit verification code sent to ${form.email}`}
        </p>
      </div>

      {step === "FORM" ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label className="text-gray-400 text-xs uppercase tracking-wider font-semibold mb-1.5 block">
              Full Name
            </label>
            <div className="relative">
              <FiUser
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
              />
              <input
                type="text"
                value={form.name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, name: e.target.value }))
                }
                required
                minLength={2}
                placeholder="John Doe"
                className="w-full bg-[#0a0a0a] border border-[#2a2a2a] focus:border-[#e50914] text-white text-sm pl-10 pr-4 py-3 rounded-sm outline-none transition-colors"
              />
            </div>
          </div>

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
            <PasswordStrengthMeter password={form.password} />
          </div>

          <button
            type="submit"
            disabled={loading || (form.password.length > 0 && !strength.isValid)}
            className="btn-red w-full text-white font-bold py-3.5 rounded-sm uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Sending Code..." : "Send Verification Code"}
            {!loading && <FiArrowRight size={15} />}
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtpAndRegister} className="space-y-4">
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
              onClick={() => setStep("FORM")}
              className="text-gray-400 hover:text-white"
            >
              Edit Details
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-red w-full text-white font-bold py-3.5 rounded-sm uppercase tracking-wider text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Verify & Create Account"}
            {!loading && <FiArrowRight size={15} />}
          </button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#1a1a1a] text-center text-sm text-gray-400">
        Already have an account?{" "}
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
