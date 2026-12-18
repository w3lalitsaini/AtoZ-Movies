import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Mail, KeyRound, RefreshCw, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import api, { getApiErrorMessage } from "../../services/api";
import { useDocumentMeta } from "../../utils/seo";

const INPUT_CLASS =
  "w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:border-red-500 focus:bg-white dark:focus:bg-slate-900 rounded-md pl-9 pr-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none transition-colors";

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
        email: email.trim().toLowerCase(),
        purpose: "verify",
      });
      toast.success("Verification code sent!");
      setCooldown(60);
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to send OTP"));
    } finally {
      setSending(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      toast.error("Enter the 6-digit verification code");
      return;
    }
    setVerifying(true);
    try {
      await api.post("/auth/verify-otp", {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      toast.success("Account verified!");
      navigate("/auth/login?verified=1");
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Verification failed"));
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
          <label
            htmlFor="verify-email"
            className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
          >
            Email
          </label>
          <div className="relative">
            <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="verify-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSend}
          disabled={sending || cooldown > 0}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 disabled:opacity-50"
        >
          <RefreshCw size={12} className={sending ? "animate-spin" : ""} />
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Send / Resend OTP"}
        </button>

        <div>
          <label
            htmlFor="verify-otp"
            className="block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300 mb-1"
          >
            6-Digit Code
          </label>
          <div className="relative">
            <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="verify-otp"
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
