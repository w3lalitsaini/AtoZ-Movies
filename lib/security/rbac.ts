import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export type AppRole = "user" | "moderator" | "admin" | "owner";

const ROLE_RANK: Record<AppRole, number> = {
  user: 0,
  moderator: 1,
  admin: 2,
  owner: 3,
};

export function isValidRole(role: unknown): role is AppRole {
  return typeof role === "string" && role in ROLE_RANK;
}

export function hasRequiredRole(
  userRole: unknown,
  allowedRoles: readonly AppRole[]
): boolean {
  if (!isValidRole(userRole)) return false;
  if (allowedRoles.includes(userRole)) return true;
  // Owner inherits all admin/moderator capabilities
  if (userRole === "owner" && allowedRoles.includes("admin")) return true;
  return false;
}

export function canAssignRole(
  actorRole: unknown,
  targetRole: AppRole
): boolean {
  if (!isValidRole(actorRole)) return false;
  if (actorRole === "owner") return true;
  if (actorRole === "admin") {
    // Regular admins cannot create/promote to admin or owner
    return targetRole === "user" || targetRole === "moderator";
  }
  return false;
}

export interface AuthSession {
  user: {
    id: string;
    email: string;
    name?: string | null;
    image?: string | null;
    role: AppRole;
  };
}

export async function requireSession(): Promise<
  { session: AuthSession; error: null } | { session: null; error: NextResponse }
> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session?.user?.email) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  const role: AppRole = isValidRole(session.user.role)
    ? session.user.role
    : "user";

  return {
    session: {
      user: {
        id: session.user.id,
        email: session.user.email,
        name: session.user.name,
        image: session.user.image,
        role,
      },
    },
    error: null,
  };
}

export async function requireRole(
  allowedRoles: readonly AppRole[]
): Promise<
  { session: AuthSession; error: null } | { session: null; error: NextResponse }
> {
  const auth = await requireSession();
  if (auth.error) return auth;

  if (!hasRequiredRole(auth.session.user.role, allowedRoles)) {
    return {
      session: null,
      error: NextResponse.json(
        { success: false, error: "Insufficient permissions" },
        { status: 403 }
      ),
    };
  }

  return auth;
}
