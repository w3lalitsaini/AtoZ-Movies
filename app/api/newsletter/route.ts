import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/db";
import Newsletter from "@/models/Newsletter";
import { emailSchema } from "@/schemas/auth.schema";
import {
  checkRateLimit,
  getClientIp,
  rateLimitExceededResponse,
} from "@/lib/security/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limitResult = await checkRateLimit(ip, {
      keyPrefix: "newsletter-ip",
      limit: 10,
      windowSeconds: 300,
    });
    if (!limitResult.allowed) {
      return rateLimitExceededResponse(limitResult.retryAfterSeconds);
    }

    const raw = await req.json().catch(() => null);
    const parsed = emailSchema.safeParse(raw?.email);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Valid email is required",
        },
        { status: 400 }
      );
    }

    await connectDB();
    const email = parsed.data;
    const exists = await Newsletter.findOne({ email }).lean();

    if (exists) {
      return NextResponse.json(
        { success: false, error: "Already subscribed!" },
        { status: 400 }
      );
    }

    await Newsletter.create({ email });
    return NextResponse.json(
      { success: true, message: "Subscribed successfully!" },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { success: false, error: "Server error" },
      { status: 500 }
    );
  }
}
