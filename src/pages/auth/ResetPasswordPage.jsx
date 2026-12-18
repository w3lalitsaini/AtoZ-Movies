import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Mail, KeyRound, Lock, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import PasswordStrengthMeter, {
  evaluatePasswordStrength,
} from "../../components/forms/PasswordStrengthMeter";
import { useDocumentMeta } from "../../utils/seo";

export default function ResetPasswordPage() {
  useDocumentMeta({ title: "Reset Password — AtoZ Movies", noIndex: true });
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState("EMAIL");
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const strength = evaluatePasswordStrength(newPassword);

  const sendCode = async () => {
    await api.post("/auth/send-otp", {
      email: email.trim(),
      purpose: "reset-password",
    });
  };

  const handleRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await sendCode();
      toast.success("Reset code sent to your email!");
      setStep("RESET");
      setCooldown(60);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to send reset code");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (!strength.isValid) {
      return toast.error("Please choose a stronger password");
    }
    setLoading(true);
    try {
      await api.post("/auth/reset-password", {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      toast.success("Password reset successfully!");
      navigate("/auth/login");
    } catch (err) {
      toast.error(err.response?.data?.error || "Reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
        Reset Password
      </h1>
      <p className="text-sm text-slate-500 mt-1 mb-5">
        {step === "EMAIL"
          ? "Request a 6-digit verification code"
          : `Enter the code sent to ${email}`}
      </p>

      {step === "EMAIL" ? (
        <form onSubmit={handleRequest} className="space-y-4">
          <div className="relative">
            <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 rounded-md pl-9 pr-3 py-2.5 text-sm text-slate-900 outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Sending..." : "Send Reset Code"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <div className="relative">
            <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="6-digit OTP"
              className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 rounded-md pl-9 pr-3 py-2.5 text-center font-mono tracking-[0.4em] text-lg text-slate-900 outline-none"
            />
          </div>

          <button
            type="button"
            disabled={cooldown > 0}
            onClick={async () => {
              await sendCode();
              setCooldown(60);
              toast.success("Code resent!");
            }}
            className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-red-600 disabled:opacity-50"
          >
            <RefreshCw size={12} />
            {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend Code"}
          </button>

          <div>
            <div className="relative">
              <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New strong password"
                className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 rounded-md pl-9 pr-3 py-2.5 text-sm text-slate-900 outline-none"
              />
            </div>
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <button
            type="submit"
            disabled={loading || (newPassword.length > 0 && !strength.isValid)}
            className="btn-primary w-full py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
          >
            {loading ? "Resetting..." : "Reset Password"}
          </button>
        </form>
      )}
    </div>
  );
}
