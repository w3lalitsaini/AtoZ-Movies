import { NextRequest, NextResponse } from "next/server";
import { sendOtpSchema } from "@/schemas/auth.schema";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { AuthServiceError, createAndSendOtp } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = sendOtpSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid email address",
        },
        { status: 400 }
      );
    }

    const { email, purpose } = parsed.data;
    const ip = getClientIp(req);

    const ipLimit = await checkRateLimit(ip, {
      keyPrefix: "send-otp-ip",
      limit: 10,
      windowSeconds: 300,
    });
    if (!ipLimit.allowed) {
      return rateLimitExceededResponse(ipLimit.retryAfterSeconds);
    }

    const emailLimit = await checkRateLimit(email, {
      keyPrefix: "send-otp-email",
      limit: 3,
      windowSeconds: 300,
    });
    if (!emailLimit.allowed) {
      return rateLimitExceededResponse(emailLimit.retryAfterSeconds);
    }

    await createAndSendOtp(email, purpose);

    return NextResponse.json({
      success: true,
      message: "Verification code sent to your email",
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }
    console.error("[send-otp] Unexpected error:", {
      name: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { success: false, error: "Failed to send verification code" },
      { status: 500 }
    );
  }
}
