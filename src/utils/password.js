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
