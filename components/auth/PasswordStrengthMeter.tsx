"use client";
import { FiCheck, FiX } from "react-icons/fi";

export interface PasswordEvaluation {
  score: number; // 0-4
  label: "Too Weak" | "Weak" | "Fair" | "Good" | "Strong";
  isValid: boolean;
  checks: {
    minLength: boolean;
    lowercase: boolean;
    uppercase: boolean;
    numberOrSymbol: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordEvaluation {
  const checks = {
    minLength: password.length >= 8 && password.length <= 128,
    lowercase: /[a-z]/.test(password),
    uppercase: /[A-Z]/.test(password),
    numberOrSymbol: /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const isValid = passedCount === 4;

  const labels: PasswordEvaluation["label"][] = [
    "Too Weak",
    "Weak",
    "Fair",
    "Good",
    "Strong",
  ];

  return {
    score: passedCount,
    label: labels[passedCount],
    isValid,
    checks,
  };
}

export default function PasswordStrengthMeter({
  password,
}: {
  password: string;
}) {
  if (!password) return null;

  const { score, label, checks } = evaluatePasswordStrength(password);

  const barColors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-emerald-500",
  ];

  const rules = [
    { ok: checks.minLength, text: "At least 8 characters" },
    { ok: checks.lowercase, text: "One lowercase letter (a-z)" },
    { ok: checks.uppercase, text: "One uppercase letter (A-Z)" },
    { ok: checks.numberOrSymbol, text: "One number or special character" },
  ];

  return (
    <div className="mt-2.5 p-3 bg-[#0a0a0a] border border-[#222] rounded-sm space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-gray-400 font-medium">Password Strength</span>
        <span
          className={`font-bold uppercase tracking-wider ${
            score === 4
              ? "text-emerald-400"
              : score >= 3
              ? "text-yellow-400"
              : "text-red-400"
          }`}
        >
          {label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors ${
              idx < score ? barColors[score - 1] : "bg-[#222]"
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
        {rules.map((r) => (
          <li
            key={r.text}
            className={`flex items-center gap-1.5 text-[11px] ${
              r.ok ? "text-emerald-400" : "text-gray-500"
            }`}
          >
            {r.ok ? <FiCheck size={12} /> : <FiX size={12} />}
            <span>{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
