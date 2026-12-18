import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, Lock, Eye, EyeOff, KeyRound, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import PasswordStrengthMeter from "../../components/forms/PasswordStrengthMeter";
import { evaluatePasswordStrength } from "../../utils/password";
import { useDocumentMeta } from "../../utils/seo";

const INPUT_CLASS =
  "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-red-500 focus:bg-white dark:focus:bg-slate-900 rounded-md pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-colors";

export default function RegisterPage() {
  useDocumentMeta({ title: "Create Account — AtoZ Movies", noIndex: true });
  const navigate = useNavigate();
  const setUser = useAuthStore((s) => s.setUser);

  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState("FORM");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const strength = evaluatePasswordStrength(form.password);

  const requestOtp = async () => {
    const { data } = await api.post("/auth/send-otp", {
      email: form.email.trim().toLowerCase(),
      purpose: "register",
      password: form.password,
    });
    return data;
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!strength.isValid) {
      toast.error("Please create a stronger password before requesting OTP");
      return;
    }
    setLoading(true);
    try {
      await requestOtp();
      toast.success("Verification code sent to your email!");
      setStep("OTP");
      setCooldown(60);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || loading) return;
    setLoading(true);
    try {
      await requestOtp();
      toast.success("New verification code sent!");
      setCooldown(60);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to resend OTP"));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      toast.error("Enter the 6-digit verification code");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/auth/register", {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        otp: otp.trim(),
      });
      setUser(data.user);
      toast.success("Account created!");
      navigate("/");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Registration failed"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
        Create Account
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
        {step === "FORM"
          ? "Join AtoZ Movies to save favorites & write reviews"
          : `Enter the 6-digit code sent to ${form.email.trim()}`}
      </p>

      {step === "FORM" ? (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <div>
            <label
              htmlFor="register-name"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
            >
              Full Name
            </label>
            <div className="relative">
              <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="John Doe"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-email"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
            >
              Email
            </label>
            <div className="relative">
              <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="register-password"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
            >
              Password
            </label>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="register-password"
                type={showPass ? "text" : "password"}
                autoComplete="new-password"
                required
                value={form.password}
                onChange={(e) =>
                  setForm((p) => ({ ...p, password: e.target.value }))
                }
                placeholder="Min 8 chars, A-Z, a-z, 0-9 or symbol"
                className={`${INPUT_CLASS} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <PasswordStrengthMeter password={form.password} />
          </div>

          <button
            type="submit"
            disabled={loading || (form.password.length > 0 && !strength.isValid)}
            className="btn-primary w-full py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Sending Code..." : "Send Verification Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label
              htmlFor="register-otp"
              className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
            >
              6-Digit OTP
            </label>
            <div className="relative">
              <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="register-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className={`${INPUT_CLASS} text-center font-mono tracking-[0.4em] text-lg`}
              />
            </div>
          </div>

          <div className="flex justify-between text-xs">
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || loading}
              className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-red-600 disabled:opacity-50"
            >
              <RefreshCw size={12} />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
            </button>
            <button
              type="button"
              onClick={() => setStep("FORM")}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              Edit Details
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Creating Account..." : "Verify & Create Account"}
          </button>
        </form>
      )}
    </div>
  );
}
