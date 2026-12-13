import connectDB from "@/lib/db";
import AuditLog from "@/models/AuditLog";

export interface AuditInput {
  actorId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
}

export async function recordAuditLog(input: AuditInput): Promise<void> {
  try {
    await connectDB();
    await AuditLog.create({
      actorId: input.actorId,
      actorEmail: input.actorEmail,
      actorRole: input.actorRole,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId || "",
      metadata: input.metadata || {},
      ip: input.ip || "",
    });
  } catch {
    // Audit logging must not crash the primary operation
  }
}
