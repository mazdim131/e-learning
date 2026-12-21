export type UserRole = "guru" | "murid" | "peneliti"

export type Permission =
  | "manage:classes"
  | "manage:modules"
  | "grade:assignments"
  | "view:class-analytics"
  | "toggle:research-sharing"
  | "view:learning-modules"
  | "submit:assignments"
  | "view:personal-progress"
  | "view:anonymized-analytics"
  | "export:datasets"
  | "view:research-instruments"

export const ROLE_LABELS: Record<UserRole, string> = {
  guru: "Guru IPA",
  murid: "Murid",
  peneliti: "Peneliti",
}

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  guru: "Kelola kelas, materi IPA, penilaian, dan analitik pembelajaran.",
  murid: "Akses modul belajar, tugas, laboratorium virtual, dan progres pribadi.",
  peneliti: "Akses analitik anonim, tren pemahaman sains, dan ekspor dataset.",
}

export const PERMISSIONS: Record<UserRole, Permission[]> = {
  guru: [
    "manage:classes",
    "manage:modules",
    "grade:assignments",
    "view:class-analytics",
    "toggle:research-sharing",
  ],
  murid: [
    "view:learning-modules",
    "submit:assignments",
    "view:personal-progress",
  ],
  peneliti: [
    "view:anonymized-analytics",
    "export:datasets",
    "view:research-instruments",
  ],
}

/**
 * Route prefix ownership per role. Used by RoleGuard to block cross-role access.
 */
export const ROLE_ROUTE_PREFIX: Record<UserRole, string> = {
  guru: "/guru",
  murid: "/murid",
  peneliti: "/peneliti",
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return PERMISSIONS[role].includes(permission)
}

export function canAccessPath(role: UserRole, pathname: string): boolean {
  // Public-ish app routes that don't require role ownership checks.
  if (pathname === "/" || pathname.startsWith("/login")) return true

  const ownPrefix = ROLE_ROUTE_PREFIX[role]
  if (pathname === ownPrefix || pathname.startsWith(ownPrefix + "/")) return true

  // Block access to other roles' protected areas.
  const isProtectedArea = Object.values(ROLE_ROUTE_PREFIX).some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  )

  return !isProtectedArea
}

export function defaultRouteForRole(role: UserRole): string {
  switch (role) {
    case "guru":
      return "/guru/dashboard"
    case "murid":
      return "/murid/dashboard"
    case "peneliti":
      return "/peneliti/dashboard"
  }
}

export function isUserRole(value: unknown): value is UserRole {
  return value === "guru" || value === "murid" || value === "peneliti"
}
