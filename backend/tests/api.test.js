import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

const mockMovieFind = vi.fn();
const mockMovieCount = vi.fn();
const mockBlogFind = vi.fn();
const mockBlogCount = vi.fn();
const mockNewsletterFindOne = vi.fn();
const mockNewsletterCreate = vi.fn();

vi.mock("../src/models/Movie.js", () => ({
  default: {
    find: (...args) => mockMovieFind(...args),
    countDocuments: (...args) => mockMovieCount(...args),
    findOneAndUpdate: vi.fn(),
    aggregate: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock("../src/models/Blog.js", () => ({
  default: {
    find: (...args) => mockBlogFind(...args),
    countDocuments: (...args) => mockBlogCount(...args),
    findOneAndUpdate: vi.fn(),
  },
}));

vi.mock("../src/models/Newsletter.js", () => ({
  default: {
    findOne: (...args) => mockNewsletterFindOne(...args),
    create: (...args) => mockNewsletterCreate(...args),
    deleteOne: vi.fn(),
  },
}));

import app from "../src/app.js";

describe("AtoZ Movies Express API v1", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /health and /api/v1/health return 200 ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const v1Res = await request(app).get("/api/v1/health");
    expect(v1Res.status).toBe(200);
    expect(v1Res.body.version).toBe("v1");
  });

  it("GET /api/v1/movies returns paginated movies", async () => {
    mockMovieFind.mockReturnValue({
      select: vi.fn().mockReturnValue({
        sort: vi.fn().mockReturnValue({
          skip: vi.fn().mockReturnValue({
            limit: vi.fn().mockReturnValue({
              lean: vi.fn().mockResolvedValue([{ _id: "m1", title: "Inception" }]),
            }),
          }),
        }),
      }),
    });
    mockMovieCount.mockResolvedValue(1);

    const res = await request(app).get("/api/v1/movies");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.movies).toHaveLength(1);
    expect(res.body.pagination.total).toBe(1);
  });

  it("rejects unauthenticated admin & user routes with 401", async () => {
    expect((await request(app).get("/api/v1/admin/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/v1/users/profile")).status).toBe(401);
    expect((await request(app).get("/api/v1/uploads")).status).toBe(401);
  });

  it("validates weak password before sending registration OTP", async () => {
    const res = await request(app).post("/api/v1/auth/send-otp").send({
      email: "user@example.com",
      purpose: "register",
      password: "123",
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("POST /api/v1/newsletter/subscribe prevents duplicate subscriptions", async () => {
    mockNewsletterFindOne.mockReturnValue({
      lean: vi.fn().mockResolvedValue({ _id: "n1", email: "a@b.com" }),
    });
    const res = await request(app)
      .post("/api/v1/newsletter/subscribe")
      .send({ email: "a@b.com" });
    expect(res.status).toBe(200);
    expect(mockNewsletterCreate).not.toHaveBeenCalled();
  });
});
