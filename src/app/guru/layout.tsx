import { RoleGuard } from "@/components/auth/role-guard"
import { GuruShell } from "@/components/dashboard/guru/guru-shell"

export default function GuruLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRoles={["guru"]}>
      <GuruShell>{children}</GuruShell>
    </RoleGuard>
  )
}
