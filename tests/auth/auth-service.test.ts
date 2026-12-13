import { describe, it, expect, vi, beforeEach } from "vitest";
import bcrypt from "bcryptjs";
import { registerSchema, strongPasswordSchema } from "@/schemas/auth.schema";

const mockUserFindOne = vi.fn();
const mockUserCreate = vi.fn();
const mockOtpFindOne = vi.fn();
const mockOtpDeleteOne = vi.fn();
const mockOtpUpdateOne = vi.fn();

vi.mock("@/lib/db", () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/models/User", () => ({
  default: {
    findOne: (...args: unknown[]) => mockUserFindOne(...args),
    create: (...args: unknown[]) => mockUserCreate(...args),
  },
}));

vi.mock("@/models/OTP", () => ({
  default: {
    findOne: (...args: unknown[]) => mockOtpFindOne(...args),
    deleteOne: (...args: unknown[]) => mockOtpDeleteOne(...args),
    updateOne: (...args: unknown[]) => mockOtpUpdateOne(...args),
  },
}));

import {
  registerUserWithOtp,
  resetPasswordWithOtp,
} from "@/services/auth.service";

describe("Auth schemas & OTP service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces strong password policy", () => {
    expect(strongPasswordSchema.safeParse("123456").success).toBe(false);
    expect(strongPasswordSchema.safeParse("weakpass").success).toBe(false);
    expect(strongPasswordSchema.safeParse("Str0ngPass!").success).toBe(true);

    const reg = registerSchema.safeParse({
      name: "Alice",
      email: "alice@example.com",
      password: "Str0ngPass!",
      otp: "123456",
    });
    expect(reg.success).toBe(true);
  });

  it("rejects expired OTP and deletes it", async () => {
    mockUserFindOne.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    });
    mockOtpFindOne.mockResolvedValue({
      _id: "otp-1",
      email: "alice@example.com",
      otp: await bcrypt.hash("123456", 4),
      attempts: 0,
      expiresAt: new Date(Date.now() - 10_000),
    });

    await expect(
      registerUserWithOtp({
        name: "Alice",
        email: "alice@example.com",
        password: "Str0ngPass!",
        otp: "123456",
      })
    ).rejects.toThrow("OTP has expired");

    expect(mockOtpDeleteOne).toHaveBeenCalledWith({ _id: "otp-1" });
    expect(mockUserCreate).not.toHaveBeenCalled();
  });

  it("increments attempts on wrong OTP and locks out at max attempts", async () => {
    mockUserFindOne.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    });
    mockOtpFindOne.mockResolvedValue({
      _id: "otp-2",
      email: "alice@example.com",
      otp: await bcrypt.hash("654321", 4),
      attempts: 4,
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      registerUserWithOtp({
        name: "Alice",
        email: "alice@example.com",
        password: "Str0ngPass!",
        otp: "000000",
      })
    ).rejects.toThrow("Invalid or expired OTP");

    expect(mockOtpDeleteOne).toHaveBeenCalledWith({ _id: "otp-2" });
  });

  it("creates user and deletes OTP only after creation succeeds", async () => {
    mockUserFindOne.mockReturnValue({
      select: vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(null) }),
    });
    mockOtpFindOne.mockResolvedValue({
      _id: "otp-3",
      email: "alice@example.com",
      otp: await bcrypt.hash("123456", 4),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mockUserCreate.mockResolvedValue({
      _id: { toString: () => "user-123" },
      name: "Alice",
      email: "alice@example.com",
    });

    const user = await registerUserWithOtp({
      name: "Alice",
      email: "alice@example.com",
      password: "Str0ngPass!",
      otp: "123456",
    });

    expect(user).toEqual({
      id: "user-123",
      name: "Alice",
      email: "alice@example.com",
    });
    expect(mockOtpDeleteOne).toHaveBeenCalledWith({ _id: "otp-3" });
  });

  it("increments tokenVersion on password reset", async () => {
    const saveMock = vi.fn().mockResolvedValue(undefined);
    const userDoc = {
      _id: "user-123",
      password: "old",
      tokenVersion: 2,
      save: saveMock,
    };

    mockOtpFindOne.mockResolvedValue({
      _id: "otp-4",
      email: "alice@example.com",
      otp: await bcrypt.hash("123456", 4),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mockUserFindOne.mockResolvedValue(userDoc);

    await resetPasswordWithOtp({
      email: "alice@example.com",
      otp: "123456",
      newPassword: "NewStr0ngPass!",
    });

    expect(userDoc.tokenVersion).toBe(3);
    expect(saveMock).toHaveBeenCalled();
    expect(mockOtpDeleteOne).toHaveBeenCalledWith({ _id: "otp-4" });
  });
});
