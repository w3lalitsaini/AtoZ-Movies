import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { useAuthStore } from "../../store/authStore";
import { useDocumentMeta } from "../../utils/seo";

export default function LoginPage() {
  useDocumentMeta({ title: "Sign In — AtoZ Movies", noIndex: true });
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const verifiedBanner = searchParams.get("verified") === "1";
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [needsVerify, setNeedsVerify] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNeedsVerify(false);
    try {
      const { data } = await api.post("/auth/login", { email, password });
      setUser(data.user);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err) {
      const msg = err.response?.data?.error || "Sign in failed";
      if (msg.toLowerCase().includes("verify")) {
        setNeedsVerify(true);
      }
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-bold uppercase text-slate-900">
        Sign In
      </h1>
      <p className="text-sm text-slate-500 mt-1 mb-5">
        Welcome back to AtoZ Movies
      </p>

      {verifiedBanner && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
          <CheckCircle2 size={15} />
          Email verified! You can sign in now.
        </div>
      )}

      {needsVerify && (
        <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertCircle size={14} /> Email verification required
          </div>
          <Link
            to={`/auth/verify?email=${encodeURIComponent(email.trim())}`}
            className="inline-block text-red-600 font-semibold hover:underline"
          >
            Verify account with OTP →
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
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
              className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 focus:bg-white rounded-md pl-9 pr-3 py-2.5 text-sm text-slate-900 outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">
            Password
          </label>
          <div className="relative">
            <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type={showPass ? "text" : "password"}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-50 border border-slate-200 focus:border-red-500 focus:bg-white rounded-md pl-9 pr-9 py-2.5 text-sm text-slate-900 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            >
              {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <div className="flex justify-between mt-2 text-xs">
            <Link to="/auth/verify" className="text-slate-500 hover:text-slate-900">
              Verify Account
            </Link>
            <Link to="/auth/reset-password" className="text-slate-500 hover:text-slate-900">
              Forgot Password?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full py-2.5 rounded-md text-sm font-semibold disabled:opacity-50"
        >
          {loading ? "Signing In..." : "Sign In"}
        </button>
      </form>
    </div>
  );
}
