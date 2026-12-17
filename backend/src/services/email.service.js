import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";

export async function sendEmail({ to, subject, html }) {
  if (env.brevoApiKey) {
    const senderEmail = env.brevoSenderEmail || env.emailFrom || env.emailUser;
    if (!senderEmail) {
      throw new ApiError(503, "Email sender address is not configured");
    }

    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": env.brevoApiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: { name: "AtoZ Movies", email: senderEmail },
        to: [{ email: to }],
        subject,
        htmlContent: html,
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const errMsg =
        typeof errBody?.message === "string"
          ? errBody.message
          : `HTTP ${res.status}`;
      throw new ApiError(502, `Email delivery failed: ${errMsg}`);
    }
    return;
  }

  if (!env.emailUser || !env.emailPassword) {
    throw new ApiError(503, "Email service is not configured");
  }

  const transporter = nodemailer.createTransport({
    host: env.emailHost,
    port: env.emailPort,
    secure: env.emailPort === 465,
    auth: { user: env.emailUser, pass: env.emailPassword },
  });

  await transporter.sendMail({
    from: `"AtoZ Movies" <${env.emailFrom || env.emailUser}>`,
    to,
    subject,
    html,
  });
}
