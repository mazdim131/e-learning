import "server-only";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession, type SessionPayload, type SessionRole } from "@/lib/auth/session";

export type CurrentUser = {
  id: bigint;
  fullName: string;
  loginId: string;
  role: SessionRole;
  schoolId: bigint | null;
};

export function dbRoleToAppRole(role: string): SessionRole {
  switch (role) {
    case "teacher":
      return "guru";
    case "student":
      return "murid";
    case "researcher":
      return "peneliti";
    default:
      return "murid";
  }
}

export function appRoleToDbRole(role: SessionRole): "student" | "teacher" | "researcher" {
  switch (role) {
    case "guru":
      return "teacher";
    case "murid":
      return "student";
    case "peneliti":
      return "researcher";
  }
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) return null;

  // Demo sessions (no DB account / no DB writes)
  if (session.sub === "demo-murid" && session.role === "murid") {
    return {
      id: BigInt(0),
      fullName: session.name || "uji coba",
      loginId: session.loginId || "DEMO-MURID",
      role: "murid",
      schoolId: null,
    };
  }
  if (session.sub === "demo-guru" && session.role === "guru") {
    return {
      id: BigInt(-1),
      fullName: session.name || "Guru Contoh",
      loginId: session.loginId || "DEMO-GURU",
      role: "guru",
      schoolId: null,
    };
  }

  let id: bigint;
  try {
    id = BigInt(session.sub);
  } catch {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      fullName: true,
      loginId: true,
      role: true,
      schoolId: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    fullName: user.fullName,
    loginId: user.loginId,
    role: dbRoleToAppRole(user.role),
    schoolId: user.schoolId,
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireRole(roles: SessionRole[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    const target =
      user.role === "guru"
        ? "/guru/dashboard"
        : user.role === "murid"
          ? "/murid/lkpd/lkpd-1"
          : "/peneliti/dashboard";
    redirect(target);
  }
  return user;
}

export function toPublicUser(user: CurrentUser) {
  return {
    id: user.id.toString(),
    fullName: user.fullName,
    loginId: user.loginId,
    role: user.role,
    schoolId: user.schoolId?.toString() ?? null,
  };
}

export function sessionToPublic(session: SessionPayload) {
  return {
    id: session.sub,
    fullName: session.name,
    loginId: session.loginId,
    role: session.role,
  };
}
