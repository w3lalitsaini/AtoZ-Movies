export function buildOtpEmailHtml({ otp, purpose = "register" }) {
  const titleMap = {
    register: "Verify Your Email Address",
    "reset-password": "Reset Your Password",
    verify: "Verify Your AtoZ Movies Account",
  };
  const heading = titleMap[purpose] || "Your Verification Code";

  return `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px; background: #ffffff; color: #111827; border: 1px solid #e5e7eb; border-radius: 10px;">
      <div style="margin-bottom: 18px;">
        <span style="font-weight: 800; font-size: 20px; color: #111827;">ATOZ</span>
        <span style="background: #dc2626; color: #ffffff; font-weight: 800; font-size: 20px; padding: 2px 8px; border-radius: 4px; margin-left: 4px;">MOVIES</span>
      </div>
      <h2 style="margin: 0 0 10px; font-size: 18px; color: #111827;">${heading}</h2>
      <p style="color: #4b5563; font-size: 14px; line-height: 1.5; margin: 0 0 20px;">
        Use the 6-digit verification code below. This code expires in 5 minutes and can only be used once.
      </p>
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; padding: 18px; border-radius: 8px; text-align: center; margin-bottom: 20px;">
        <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #dc2626;">${otp}</span>
      </div>
      <p style="color: #6b7280; font-size: 12px; margin: 0;">
        If you did not request this code, you can safely ignore this email.
      </p>
    </div>
  `;
}
