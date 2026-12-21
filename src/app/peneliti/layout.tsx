import { RoleGuard } from "@/components/auth/role-guard"

export default function PenelitiLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowedRoles={["peneliti"]}>{children}</RoleGuard>
}
