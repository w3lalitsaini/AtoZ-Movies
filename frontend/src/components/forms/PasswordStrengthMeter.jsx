import { Check, X } from "lucide-react";

export function evaluatePasswordStrength(password = "") {
  const checks = {
    minLength: password.length >= 8 && password.length <= 128,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    numberOrSymbol: /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const labels = ["Too Weak", "Weak", "Fair", "Good", "Strong"];
  return {
    score,
    label: labels[score],
    isValid: score === 4,
    checks,
  };
}

export default function PasswordStrengthMeter({ password }) {
  if (!password) return null;
  const { score, label, checks } = evaluatePasswordStrength(password);
  const barColors = ["bg-red-500", "bg-orange-500", "bg-amber-500", "bg-emerald-600"];
  const rules = [
    { ok: checks.minLength, text: "8+ characters" },
    { ok: checks.lowercase, text: "Lowercase (a-z)" },
    { ok: checks.uppercase, text: "Uppercase (A-Z)" },
    { ok: checks.numberOrSymbol, text: "Number or symbol" },
  ];

  return (
    <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600 font-medium">Password Strength</span>
        <span
          className={`font-bold ${
            score === 4 ? "text-emerald-600" : score >= 3 ? "text-amber-600" : "text-red-600"
          }`}
        >
          {label}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full ${
              i < score ? barColors[score - 1] : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-1 pt-1">
        {rules.map((r) => (
          <li
            key={r.text}
            className={`flex items-center gap-1 text-[11px] ${
              r.ok ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            {r.ok ? <Check size={12} /> : <X size={12} />}
            <span>{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
