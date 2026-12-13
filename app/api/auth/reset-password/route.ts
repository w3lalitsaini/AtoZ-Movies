import { NextRequest, NextResponse } from "next/server";
import { resetPasswordSchema } from "@/schemas/auth.schema";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import {
  AuthServiceError,
  resetPasswordWithOtp,
} from "@/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limitResult = await checkRateLimit(ip, {
      keyPrefix: "reset-password-ip",
      limit: 10,
      windowSeconds: 300,
    });
    if (!limitResult.allowed) {
      return rateLimitExceededResponse(limitResult.retryAfterSeconds);
    }

    const body = await req.json().catch(() => null);
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid reset request",
        },
        { status: 400 }
      );
    }

    await resetPasswordWithOtp(parsed.data);

    return NextResponse.json({
      success: true,
      message: "Password reset successful. You can now sign in.",
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { success: false, error: "Failed to reset password" },
      { status: 500 }
    );
  }
}
