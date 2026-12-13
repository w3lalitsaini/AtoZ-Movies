import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
const mockUserFindById = vi.fn();
const mockMovieExists = vi.fn();
const mockHistoryFindOneAndUpdate = vi.fn();
const mockHistoryCountDocuments = vi.fn();
const mockHistoryDeleteMany = vi.fn();
const mockReviewFindById = vi.fn();
const mockReviewUpdateOne = vi.fn();
const mockRecalculateRating = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

vi.mock("@/models/User", () => ({
  default: { findById: (...args: unknown[]) => mockUserFindById(...args) },
}));
vi.mock("@/models/Movie", () => ({
  default: { exists: (...args: unknown[]) => mockMovieExists(...args) },
}));
vi.mock("@/models/WatchHistory", () => ({
  default: {
    findOneAndUpdate: (...args: unknown[]) => mockHistoryFindOneAndUpdate(...args),
    countDocuments: (...args: unknown[]) => mockHistoryCountDocuments(...args),
    deleteMany: (...args: unknown[]) => mockHistoryDeleteMany(...args),
  },
}));
vi.mock("@/models/Review", () => ({
  default: {
    findById: (...args: unknown[]) => mockReviewFindById(...args),
    updateOne: (...args: unknown[]) => mockReviewUpdateOne(...args),
  },
}));
vi.mock("@/services/review.service", () => ({
  recalculateMovieRating: (...args: unknown[]) => mockRecalculateRating(...args),
}));

import {
  POST as postHistory,
  DELETE as deleteHistory,
} from "@/app/api/users/history/route";
import { PATCH as patchReview } from "@/app/api/reviews/[id]/route";
import { POST as reportReview } from "@/app/api/reviews/[id]/report/route";

describe("Watch history & review actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetServerSession.mockResolvedValue({
      user: { id: "507f1f77bcf86cd799439011", email: "u@example.com", role: "user" },
    });
  });

  it("respects privacy.trackWatchHistory = false", async () => {
    mockUserFindById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ privacy: { trackWatchHistory: false } }),
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/users/history", {
      method: "POST",
      body: JSON.stringify({ movieId: "507f1f77bcf86cd799439012" }),
    });
    const res = await postHistory(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.tracked).toBe(false);
    expect(mockHistoryFindOneAndUpdate).not.toHaveBeenCalled();
  });

  it("records deduplicated watch history when enabled", async () => {
    mockUserFindById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({ privacy: { trackWatchHistory: true } }),
      }),
    });
    mockMovieExists.mockResolvedValue({ _id: "507f1f77bcf86cd799439012" });
    mockHistoryFindOneAndUpdate.mockResolvedValue({});
    mockHistoryCountDocuments.mockResolvedValue(1);

    const req = new NextRequest("http://localhost:3000/api/users/history", {
      method: "POST",
      body: JSON.stringify({ movieId: "507f1f77bcf86cd799439012" }),
    });
    const res = await postHistory(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.tracked).toBe(true);
    expect(mockHistoryFindOneAndUpdate).toHaveBeenCalled();
  });

  it("clears watch history on ?clear=true", async () => {
    mockHistoryDeleteMany.mockResolvedValue({ deletedCount: 3 });
    const req = new NextRequest("http://localhost:3000/api/users/history?clear=true", {
      method: "DELETE",
    });
    const res = await deleteHistory(req);
    expect(res.status).toBe(200);
    expect(mockHistoryDeleteMany).toHaveBeenCalledWith({
      user: "507f1f77bcf86cd799439011",
    });
  });

  it("prevents editing another user's review", async () => {
    mockReviewFindById.mockResolvedValue({
      _id: "507f1f77bcf86cd799439099",
      user: { toString: () => "other-user-id" },
    });

    const req = new NextRequest("http://localhost:3000/api/reviews/507f1f77bcf86cd799439099", {
      method: "PATCH",
      body: JSON.stringify({ rating: 9 }),
    });
    const res = await patchReview(req, {
      params: Promise.resolve({ id: "507f1f77bcf86cd799439099" }),
    });
    expect(res.status).toBe(403);
  });

  it("prevents duplicate review reports by same user", async () => {
    mockReviewFindById.mockReturnValue({
      select: vi.fn().mockResolvedValue({
        reports: [{ user: { toString: () => "507f1f77bcf86cd799439011" } }],
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/reviews/507f1f77bcf86cd799439099/report", {
      method: "POST",
      body: JSON.stringify({ reason: "Spam content" }),
    });
    const res = await reportReview(req, {
      params: Promise.resolve({ id: "507f1f77bcf86cd799439099" }),
    });
    expect(res.status).toBe(400);
  });
});
