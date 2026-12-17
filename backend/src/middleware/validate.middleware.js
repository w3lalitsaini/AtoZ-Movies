import { ApiError } from "../utils/apiError.js";

export function validate(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message || "Invalid request body";
      return next(new ApiError(400, firstMsg, parsed.error.issues));
    }
    req.body = parsed.data;
    next();
  };
}
