import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Mail, KeyRound, RefreshCw, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useDocumentMeta } from "../../utils/seo";

export default function VerifyOtpPage() {
  useDocumentMeta({ title: "Verify Account — AtoZ Movies", noIndex: true });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSend = async () => {
    if (!email.trim()) return toast.error("Enter your email first");
    setSending(true);
    try {
      await api.post("/auth/send-otp", {
        email: email.trim(),
        purpose: "verify",
      });
      toast.success("Verification code sent!");
      setCooldown(60);
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to send OTP");
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setVerifying(true);
    try {
      await api.post("/auth/verify-otp", {
        email: email.trim(),
        otp: otp.trim(),
      });
      toast.success("Account verified!");
      navigate("/auth/login?verified=1");
    } catch (err) {
      toast.error(err.response?.data?.error || "Verification failed");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900 dark:text-white">
        Verify Account
      </h1>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5">
        For existing unverified accounts. New users should sign up on the{" "}
        <Link to="/auth/register" className="text-red-600 font-semibold hover:underline">
          Register
        </Link>{" "}
        tab.
      </p>

      <form onSubmit={handleVerify} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            Email
          </label>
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
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={sending || cooldown > 0}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 disabled:opacity-50"
        >
          <RefreshCw size={12} className={sending ? "animate-spin" : ""} />
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Send / Resend OTP"}
        </button>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            6-Digit Code
          </label>
          <div className="relative">
            <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="000000"
              className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 rounded-md pl-9 pr-3 py-2.5 text-center font-mono tracking-[0.4em] text-lg text-slate-900 outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={verifying}
          className="btn-primary w-full py-2.5 rounded-md text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <CheckCircle2 size={16} />
          {verifying ? "Verifying..." : "Verify Account"}
        </button>
      </form>
    </div>
  );
}
