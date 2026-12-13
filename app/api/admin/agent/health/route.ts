import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { Redis } from "ioredis";
import connectDB from "@/lib/db";
import { requireRole } from "@/lib/security/rbac";

export async function GET() {
  const auth = await requireRole(["admin", "owner"]);
  if (auth.error) return auth.error;

  const health: {
    mongodb: string;
    redis: string;
    tmdb: string;
    latency: Record<string, string>;
  } = {
    mongodb: "checking",
    redis: "checking",
    tmdb: "checking",
    latency: {},
  };

  try {
    await connectDB();
    health.mongodb =
      mongoose.connection.readyState === 1 ? "connected" : "disconnected";

    if (process.env.REDIS_URL) {
      const startRedis = Date.now();
      const redis = new Redis(process.env.REDIS_URL);
      try {
        await redis.ping();
        health.redis = "active";
        health.latency.redis = `${Date.now() - startRedis}ms`;
      } finally {
        await redis.quit();
      }
    } else {
      health.redis = "not_configured";
    }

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
