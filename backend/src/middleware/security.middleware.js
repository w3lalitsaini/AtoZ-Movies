import crypto from "crypto";
import { env } from "../config/env.js";
import { ApiError } from "../utils/apiError.js";

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function requestId(req, res, next) {
  const id = req.headers["x-request-id"] || crypto.randomUUID();
  req.id = String(id);
  res.setHeader("X-Request-Id", req.id);
  next();
}

export function csrfOriginCheck(req, _res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const hasAuthCookie = Boolean(
    req.cookies?.accessToken || req.cookies?.refreshToken
  );
  const origin = req.headers.origin;

  if (hasAuthCookie && origin && !env.allowedOrigins.includes(origin)) {
    return next(new ApiError(403, "Cross-origin request blocked"));
  }

  next();
}
