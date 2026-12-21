import { RoleGuard } from "@/components/auth/role-guard"

export default function MuridLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowedRoles={["murid"]}>{children}</RoleGuard>
}
