import AuditLog from "../models/AuditLog.js";

export async function recordAudit({
  actor,
  action,
  targetType,
  targetId = "",
  metadata = {},
  ip = "",
}) {
  try {
    if (!actor?.id) return;
    await AuditLog.create({
      actorId: actor.id,
      actorEmail: actor.email || "unknown",
      actorRole: actor.role || "admin",
      action,
      targetType,
      targetId: String(targetId || ""),
      metadata,
      ip,
    });
  } catch {
    // Audit logging should never crash primary business flow
  }
}
