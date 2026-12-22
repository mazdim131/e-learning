import { requireRole } from "@/lib/auth/server";
import { GuruAuthShell } from "@/components/dashboard/guru/guru-auth-shell";

export const instant = false;

export default async function GuruLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["guru"]);

  return (
    <GuruAuthShell
      user={{
        id: user.id.toString(),
        fullName: user.fullName,
        loginId: user.loginId,
        role: user.role,
      }}
    >
      {children}
    </GuruAuthShell>
  );
}
