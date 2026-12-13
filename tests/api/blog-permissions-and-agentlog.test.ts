import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockGetServerSession = vi.fn();
const mockBlogFind = vi.fn();
const mockBlogCountDocuments = vi.fn();
const mockBlogCreate = vi.fn();
const mockBlogFindOne = vi.fn();
const mockBlogFindOneAndUpdate = vi.fn();
const mockBlogFindOneAndDelete = vi.fn();
const mockAgentLogCreate = vi.fn();
const mockAgentLogFind = vi.fn();
const mockAgentMemoryFind = vi.fn();

vi.mock("next-auth", () => ({
  getServerSession: (...args: unknown[]) => mockGetServerSession(...args),
}));
vi.mock("@/lib/auth", () => ({ authOptions: {} }));
vi.mock("@/lib/db", () => ({ default: vi.fn().mockResolvedValue(undefined) }));

vi.mock("@/models/Blog", () => ({
  default: {
    find: (...args: unknown[]) => mockBlogFind(...args),
    countDocuments: (...args: unknown[]) => mockBlogCountDocuments(...args),
    create: (...args: unknown[]) => mockBlogCreate(...args),
    findOne: (...args: unknown[]) => mockBlogFindOne(...args),
    findOneAndUpdate: (...args: unknown[]) => mockBlogFindOneAndUpdate(...args),
    findOneAndDelete: (...args: unknown[]) => mockBlogFindOneAndDelete(...args),
  },
}));

vi.mock("@/models/AgentLog", () => ({
  default: {
    create: (...args: unknown[]) => mockAgentLogCreate(...args),
    find: (...args: unknown[]) => mockAgentLogFind(...args),
  },
}));

vi.mock("@/models/AgentMemory", () => ({
  default: {
    find: (...args: unknown[]) => mockAgentMemoryFind(...args),
  },
}));

import { GET as getBlogs, POST as postBlog } from "@/app/api/blog/route";
import {
  GET as getBlogBySlug,
  PUT as putBlogBySlug,
  DELETE as deleteBlogBySlug,
} from "@/app/api/blog/[slug]/route";
import { handleAgentFailure } from "@/lib/ai/errorHandler";
import { analyzePerformance } from "@/lib/ai/improver";

describe("Blog permissions & AgentLog status compatibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /api/blog restricts public callers to published posts", async () => {
    mockGetServerSession.mockResolvedValue(null);
    mockBlogCountDocuments.mockResolvedValue(0);
    mockBlogFind.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          skip: vi.fn().mockReturnValue({
            limit: vi.fn().mockReturnValue({
              select: vi.fn().mockReturnValue({
                lean: vi.fn().mockResolvedValue([]),
              }),
            }),
          }),
        }),
      }),
    });

    const req = new NextRequest("http://localhost:3000/api/blog");
    const res = await getBlogs(req);
    expect(res.status).toBe(200);
    expect(mockBlogCountDocuments).toHaveBeenCalledWith({ status: "published" });
  });

  it("POST /api/blog enforces RBAC (401 guest, 403 user, 201 owner)", async () => {
    const makeReq = () =>
      new NextRequest("http://localhost:3000/api/blog", {
        method: "POST",
        body: JSON.stringify({
          title: "Test Post",
          excerpt: "Short excerpt",
          content: "Full content body",
        }),
      });

    mockGetServerSession.mockResolvedValue(null);
    expect((await postBlog(makeReq())).status).toBe(401);

    mockGetServerSession.mockResolvedValue({
      user: { id: "u1", email: "user@example.com", role: "user" },
    });
    expect((await postBlog(makeReq())).status).toBe(403);

    mockGetServerSession.mockResolvedValue({
      user: { id: "u2", email: "owner@example.com", role: "owner" },
    });
    mockBlogCreate.mockResolvedValue({ _id: "b1", slug: "test-post" });
    expect((await postBlog(makeReq())).status).toBe(201);
  });

  it("GET/PUT/DELETE /api/blog/[slug] enforces draft visibility and role permissions", async () => {
    // Public cannot see drafts (findOneAndUpdate filters status: "published")
    mockGetServerSession.mockResolvedValue(null);
    mockBlogFindOneAndUpdate.mockReturnValue({
      populate: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue(null),
      }),
    });
    const getRes = await getBlogBySlug(
      new NextRequest("http://localhost:3000/api/blog/draft-post"),
      { params: Promise.resolve({ slug: "draft-post" }) }
    );
    expect(getRes.status).toBe(404);

    // Moderator can PUT, cannot DELETE
    mockGetServerSession.mockResolvedValue({
      user: { id: "m1", email: "mod@example.com", role: "moderator" },
    });
    mockBlogFindOneAndUpdate.mockResolvedValue({ _id: "b1", slug: "draft-post" });
    const putRes = await putBlogBySlug(
      new NextRequest("http://localhost:3000/api/blog/draft-post", {
        method: "PUT",
        body: JSON.stringify({ title: "Updated" }),
      }),
      { params: Promise.resolve({ slug: "draft-post" }) }
    );
    expect(putRes.status).toBe(200);

    const delModRes = await deleteBlogBySlug(
      new NextRequest("http://localhost:3000/api/blog/draft-post", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ slug: "draft-post" }) }
    );
    expect(delModRes.status).toBe(403);

    // Owner can DELETE
    mockGetServerSession.mockResolvedValue({
      user: { id: "o1", email: "owner@example.com", role: "owner" },
    });
    mockBlogFindOneAndDelete.mockResolvedValue({ _id: "b1" });
    const delOwnerRes = await deleteBlogBySlug(
      new NextRequest("http://localhost:3000/api/blog/draft-post", {
        method: "DELETE",
      }),
      { params: Promise.resolve({ slug: "draft-post" }) }
    );
    expect(delOwnerRes.status).toBe(200);
  });

  it("Agent errorHandler and improver both use schema-valid status: 'fail'", async () => {
    mockAgentLogCreate.mockResolvedValue({});
    await handleAgentFailure(new Error("boom"), {
      task: "generate_movie",
      retryCount: 3,
      payload: {},
    });
    expect(mockAgentLogCreate).toHaveBeenCalledWith(
      expect.objectContaining({ status: "fail" })
    );

    mockAgentMemoryFind.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([]),
      }),
    });
    mockAgentLogFind.mockReturnValue({
      sort: vi.fn().mockReturnValue({
        limit: vi.fn().mockResolvedValue([]),
      }),
    });
    await analyzePerformance();
    expect(mockAgentLogFind).toHaveBeenCalledWith({ status: "fail" });
  });
});
