import { NextRequest, NextResponse } from "next/server";
import { verifyAccountSchema } from "@/schemas/auth.schema";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";
import { AuthServiceError, verifyAccountWithOtp } from "@/services/auth.service";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = verifyAccountSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Invalid verification payload",
        },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const ipLimit = await checkRateLimit(ip, {
      keyPrefix: "verify-otp-ip",
      limit: 15,
      windowSeconds: 300,
    });
    if (!ipLimit.allowed) {
      return rateLimitExceededResponse(ipLimit.retryAfterSeconds);
    }

    const result = await verifyAccountWithOtp(parsed.data);
    return NextResponse.json({
      success: true,
      message: "Account verified successfully. You can now sign in.",
      data: result,
    });
  } catch (error) {
    if (error instanceof AuthServiceError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.status }
      );
    }
    return NextResponse.json(
      { success: false, error: "Failed to verify account" },
      { status: 500 }
    );
  }
}
