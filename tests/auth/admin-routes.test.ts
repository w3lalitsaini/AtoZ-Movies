import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

import { GET as getAgentConfig, POST as postAgentConfig } from "@/app/api/admin/agent/config/route";
import { GET as getAgentHealth } from "@/app/api/admin/agent/health/route";
import { GET as getAgentStats } from "@/app/api/admin/agent/stats/route";
import { GET as getAdminUsers } from "@/app/api/admin/users/route";
import { GET as getUpload } from "@/app/api/upload/route";
import { GET as getCronAgentRun } from "@/app/api/cron/agent-run/route";

describe("Admin, Upload & Cron endpoint authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.AGENT_SECRET;
  });

  it("rejects unauthenticated callers on all admin & upload endpoints with 401", async () => {
    mockGetServerSession.mockResolvedValue(null);

    const req = new NextRequest("http://localhost:3000/api/admin/agent/config", {
      method: "POST",
      body: JSON.stringify({ systemEnabled: false }),
    });

    expect((await getAgentConfig()).status).toBe(401);
    expect((await postAgentConfig(req)).status).toBe(401);
    expect((await getAgentHealth()).status).toBe(401);
    expect((await getAgentStats()).status).toBe(401);
    expect((await getAdminUsers()).status).toBe(401);
    expect((await getUpload()).status).toBe(401);
  });

  it("rejects non-admin users with 403", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });

    expect((await getAgentConfig()).status).toBe(403);
    expect((await getAdminUsers()).status).toBe(403);
    expect((await getUpload()).status).toBe(403);
  });

  it("cron endpoint fails closed when AGENT_SECRET is unset", async () => {
    const req = new NextRequest("http://localhost:3000/api/cron/agent-run");
    const res = await getCronAgentRun(req);
    expect(res.status).toBe(401);
  });
});
