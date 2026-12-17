import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

const mockMovieFind = vi.fn();
const mockMovieCount = vi.fn();
const mockMovieFindOneAndUpdate = vi.fn();
const mockBlogFind = vi.fn();
const mockBlogCount = vi.fn();
const mockNewsletterFindOne = vi.fn();
const mockNewsletterCreate = vi.fn();
const mockUserFindById = vi.fn();
const mockUserFindOne = vi.fn();
const mockOtpFindOne = vi.fn();

vi.mock("../src/models/Movie.js", () => ({
  default: {
    find: (...args) => mockMovieFind(...args),
    countDocuments: (...args) => mockMovieCount(...args),
    findOneAndUpdate: (...args) => mockMovieFindOneAndUpdate(...args),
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

vi.mock("../src/models/User.js", () => ({
  default: {
    findById: (...args) => mockUserFindById(...args),
    findOne: (...args) => mockUserFindOne(...args),
    create: vi.fn(),
  },
}));

vi.mock("../src/models/OTP.js", () => ({
  default: {
    findOne: (...args) => mockOtpFindOne(...args),
    findOneAndUpdate: vi.fn(),
    deleteOne: vi.fn(),
  },
}));

import app from "../src/app.js";
import { env } from "../src/config/env.js";

describe("AtoZ Movies Express API v1", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /health and /api/v1/health return 200 with request id", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.version).toBe("v1");
    expect(typeof res.body.uptimeSeconds).toBe("number");
    expect(res.headers["x-request-id"]).toBeTruthy();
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

    const res = await request(app).get("/api/v1/movies?page=1&limit=10");
    expect(res.status).toBe(200);
    expect(res.body.movies).toHaveLength(1);
    expect(res.body.pagination.total).toBe(1);
  });

  it("GET /api/v1/movies/:slug returns 404 when not found", async () => {
    mockMovieFindOneAndUpdate.mockReturnValue({
      lean: vi.fn().mockResolvedValue(null),
    });
    const res = await request(app).get("/api/v1/movies/missing-slug");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("rejects unauthenticated protected routes with 401", async () => {
    expect((await request(app).get("/api/v1/admin/dashboard")).status).toBe(401);
    expect((await request(app).get("/api/v1/users/profile")).status).toBe(401);
    expect((await request(app).get("/api/v1/uploads")).status).toBe(401);
    expect((await request(app).post("/api/v1/comments/movie")).status).toBe(401);
  });

  it("rejects non-admin user on admin endpoints with 403", async () => {
    const token = jwt.sign(
      { id: "u1", email: "user@example.com", role: "user", tokenVersion: 0 },
      env.jwtSecret
    );
    mockUserFindById.mockReturnValue({
      select: vi.fn().mockReturnValue({
        lean: vi.fn().mockResolvedValue({
          _id: "u1",
          name: "User",
          email: "user@example.com",
          role: "user",
          isBanned: false,
          tokenVersion: 0,
        }),
      }),
    });

    const res = await request(app)
      .get("/api/v1/admin/dashboard")
      .set("Cookie", [`accessToken=${token}`]);
    expect(res.status).toBe(403);
  });

  it("blocks cross-origin cookie-authenticated state-changing requests (CSRF)", async () => {
    const res = await request(app)
      .post("/api/v1/newsletter/subscribe")
      .set("Cookie", ["accessToken=fake"])
      .set("Origin", "https://evil.example.com")
      .send({ email: "a@b.com" });
    expect(res.status).toBe(403);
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

  it("rejects expired OTP on verify-otp", async () => {
    mockOtpFindOne.mockResolvedValue({
      _id: "otp1",
      email: "user@example.com",
      otp: "hash",
      attempts: 0,
      expiresAt: new Date(Date.now() - 5000),
    });

    const res = await request(app).post("/api/v1/auth/verify-otp").send({
      email: "user@example.com",
      otp: "123456",
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("expired");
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

  it("returns 404 JSON for unknown routes", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
