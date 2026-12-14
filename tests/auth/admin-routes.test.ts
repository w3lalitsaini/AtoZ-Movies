import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

import { GET as getAdminUsers } from "@/app/api/admin/users/route";
import { GET as getUpload } from "@/app/api/upload/route";
import { POST as postGenerateMovie } from "@/app/api/admin/movies/generate/route";

describe("Admin & Upload endpoint authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated callers on admin & upload endpoints with 401", async () => {
    mockGetServerSession.mockResolvedValue(null);

    const req = new NextRequest("http://localhost:3000/api/admin/movies/generate", {
      method: "POST",
      body: JSON.stringify({ title: "Inception" }),
    });

    expect((await getAdminUsers()).status).toBe(401);
    expect((await getUpload()).status).toBe(401);
    expect((await postGenerateMovie(req)).status).toBe(401);
  });

  it("rejects non-admin users with 403", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });

    const req = new NextRequest("http://localhost:3000/api/admin/movies/generate", {
      method: "POST",
      body: JSON.stringify({ title: "Inception" }),
    });

    expect((await getAdminUsers()).status).toBe(403);
    expect((await getUpload()).status).toBe(403);
    expect((await postGenerateMovie(req)).status).toBe(403);
  });
});
