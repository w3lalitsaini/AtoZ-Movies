import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
const mockMovieFindOneAndUpdate = vi.fn();
const mockMovieFindByIdAndUpdate = vi.fn();
const mockAIJobFindById = vi.fn();
const mockUserFindById = vi.fn();
const mockReviewFindById = vi.fn();
const mockNotificationCreate = vi.fn();
const mockAuditCreate = vi.fn();
const mockRecalculateRating = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));
vi.mock("@/lib/ai/logger", () => ({
  logAgentActivity: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/models/Movie", () => ({
  default: {
    findOneAndUpdate: (...args: unknown[]) => mockMovieFindOneAndUpdate(...args),
    findByIdAndUpdate: (...args: unknown[]) => mockMovieFindByIdAndUpdate(...args),
  },
}));
vi.mock("@/models/AIJob", () => ({
  default: {
    findById: (...args: unknown[]) => mockAIJobFindById(...args),
  },
}));
vi.mock("@/models/User", () => ({
  default: {
    findById: (...args: unknown[]) => mockUserFindById(...args),
  },
}));
vi.mock("@/models/Review", () => ({
  default: {
    findById: (...args: unknown[]) => mockReviewFindById(...args),
  },
}));
vi.mock("@/models/Notification", () => ({
  default: {
    create: (...args: unknown[]) => mockNotificationCreate(...args),
  },
}));
vi.mock("@/models/AuditLog", () => ({
  default: {
    create: (...args: unknown[]) => mockAuditCreate(...args),
  },
}));
vi.mock("@/services/review.service", () => ({
  recalculateMovieRating: (...args: unknown[]) => mockRecalculateRating(...args),
}));

import { publishContent } from "@/lib/ai/agents/publisher";
import { PATCH as patchAIJob } from "@/app/api/admin/ai/jobs/route";
import { PATCH as patchAdminUser } from "@/app/api/admin/users/[id]/route";
import { PATCH as patchAdminReview } from "@/app/api/admin/reviews/route";

describe("Admin CMS, RBAC escalation & AI draft approval", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("AI publishContent saves as inactive draft with humanApproved: false", async () => {
    mockMovieFindOneAndUpdate.mockResolvedValue({
      _id: "m1",
      slug: "interstellar",
      status: "inactive",
      humanApproved: false,
    });

    await publishContent({
      title: "Interstellar",
      content: "Review content",
      metadata: { voteAverage: 8.7, releaseDate: "2014-11-07", genres: ["Sci-Fi"] },
      seo: { title: "Interstellar SEO", metaDescription: "Desc" },
      type: "movie",
    });

    const updateArg = mockMovieFindOneAndUpdate.mock.calls[0][1];
    expect(updateArg.$setOnInsert.status).toBe("inactive");
    expect(updateArg.$setOnInsert.humanApproved).toBe(false);
  });

  it("approving an AIJob activates the target Movie and logs audit", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "507f1f77bcf86cd799439001", email: "admin@example.com", role: "admin" },
    });

    const jobSave = vi.fn().mockResolvedValue(undefined);
    mockAIJobFindById.mockResolvedValue({
      _id: "507f1f77bcf86cd799439020",
      jobId: "job_1",
      targetType: "Movie",
      targetId: "507f1f77bcf86cd799439021",
      approvalStatus: "pending",
      save: jobSave,
    });
    mockMovieFindByIdAndUpdate.mockResolvedValue({});

    const req = new NextRequest("http://localhost:3000/api/admin/ai/jobs", {
      method: "PATCH",
      body: JSON.stringify({
        id: "507f1f77bcf86cd799439020",
        decision: "approved",
      }),
    });
    const res = await patchAIJob(req);
    expect(res.status).toBe(200);
    expect(mockMovieFindByIdAndUpdate).toHaveBeenCalledWith(
      "507f1f77bcf86cd799439021",
      { $set: { humanApproved: true, status: "active" } }
    );
    expect(mockAuditCreate).toHaveBeenCalled();
  });

  it("prevents regular admin from promoting a user to owner or admin", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "507f1f77bcf86cd799439001", email: "admin@example.com", role: "admin" },
    });
    mockUserFindById.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        _id: { toString: () => "507f1f77bcf86cd799439002" },
        role: "user",
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/admin/users/507f1f77bcf86cd799439002", {
      method: "PATCH",
      body: JSON.stringify({ role: "owner" }),
    });
    const res = await patchAdminUser(req, {
      params: Promise.resolve({ id: "507f1f77bcf86cd799439002" }),
    });
    expect(res.status).toBe(403);
  });

  it("moderates review, recalculates rating, and notifies author", async () => {
    mockGetServerSession.mockResolvedValue({
      user: { id: "507f1f77bcf86cd799439001", email: "mod@example.com", role: "moderator" },
    });

    const reviewSave = vi.fn().mockResolvedValue(undefined);
    mockReviewFindById.mockResolvedValue({
      _id: "507f1f77bcf86cd799439030",
      movie: "507f1f77bcf86cd799439031",
      user: "507f1f77bcf86cd799439032",
      status: "pending",
      isApproved: false,
      save: reviewSave,
    });

    const req = new NextRequest("http://localhost:3000/api/admin/reviews", {
      method: "PATCH",
      body: JSON.stringify({
        id: "507f1f77bcf86cd799439030",
        decision: "approved",
      }),
    });
    const res = await patchAdminReview(req);
    expect(res.status).toBe(200);
    expect(mockRecalculateRating).toHaveBeenCalledWith("507f1f77bcf86cd799439031");
    expect(mockNotificationCreate).toHaveBeenCalled();
  });
});
