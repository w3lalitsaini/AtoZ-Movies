import { describe, it, expect, vi, beforeEach } from "vitest";

const mockGetServerSession = vi.fn();
vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));

import {
  canAssignRole,
  hasRequiredRole,
  requireRole,
  requireSession,
} from "@/lib/security/rbac";

describe("RBAC utilities", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("checks role hierarchy and owner inheritance", () => {
    expect(hasRequiredRole("admin", ["admin"])).toBe(true);
    expect(hasRequiredRole("owner", ["admin"])).toBe(true);
    expect(hasRequiredRole("moderator", ["admin"])).toBe(false);
    expect(hasRequiredRole("user", ["moderator", "admin"])).toBe(false);
    expect(hasRequiredRole(undefined, ["user"])).toBe(false);
  });

  it("prevents privilege escalation in canAssignRole", () => {
    expect(canAssignRole("owner", "admin")).toBe(true);
    expect(canAssignRole("owner", "owner")).toBe(true);
    expect(canAssignRole("admin", "moderator")).toBe(true);
    expect(canAssignRole("admin", "user")).toBe(true);
    expect(canAssignRole("admin", "admin")).toBe(false);
    expect(canAssignRole("admin", "owner")).toBe(false);
    expect(canAssignRole("moderator", "user")).toBe(false);
    expect(canAssignRole("user", "admin")).toBe(false);
  });

  it("requireSession returns 401 when unauthenticated", async () => {
    mockGetServerSession.mockResolvedValue(null);
    const res = await requireSession();
    expect(res.session).toBeNull();
    expect(res.error?.status).toBe(401);
  });

  it("requireRole returns 403 when role is insufficient", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });
    const res = await requireRole(["admin", "owner"]);
    expect(res.session).toBeNull();
    expect(res.error?.status).toBe(403);
  });

  it("requireRole allows owner when admin is required", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "u2", email: "owner@example.com", role: "owner" },
    });
    const res = await requireRole(["admin"]);
    expect(res.error).toBeNull();
    expect(res.session?.user.role).toBe("owner");
  });
});
