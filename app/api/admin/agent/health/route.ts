import { NextResponse } from "next/server";
import mongoose from "mongoose";
import connectDB from "@/lib/db";
import { getConfiguredGeminiModel, isGeminiConfigured } from "@/lib/ai/gemini";
import { requireRole } from "@/lib/security/rbac";

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  const health: {
    mongodb: string;
    inngest: string;
    gemini: string;
    tmdb: string;
    latency: Record<string, string>;
  } = {
    mongodb: "checking",
    inngest: "checking",
    gemini: "checking",
    tmdb: "checking",
    latency: {},
  };

  try {
    const startDb = Date.now();
    await connectDB();
    health.mongodb =
      mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    health.latency.mongodb = `${Date.now() - startDb}ms`;

    health.inngest = process.env.INNGEST_EVENT_KEY
      ? "configured"
      : "dev_or_unconfigured";

    health.gemini = isGeminiConfigured()
      ? `configured (${getConfiguredGeminiModel()})`
      : "not_configured";

    if (process.env.TMDB_API_KEY) {
      const startTmdb = Date.now();
      const tmdbRes = await fetch(
        `https://api.themoviedb.org/3/movie/popular?api_key=${process.env.TMDB_API_KEY}`
      );
      if (tmdbRes.ok) {
        health.tmdb = "healthy";
        health.latency.tmdb = `${Date.now() - startTmdb}ms`;
      } else {
        health.tmdb = "degraded";
      }
    } else {
      health.tmdb = "not_configured";
    }

    return NextResponse.json({ success: true, health });
  } catch {
    return NextResponse.json(
      { success: false, error: "Health check failed" },
      { status: 500 }
    );
  }
}
