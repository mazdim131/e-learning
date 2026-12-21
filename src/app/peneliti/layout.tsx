import { requireRole } from "@/lib/auth/server";
import { RoleProvider } from "@/components/auth/role-context";

export const instant = false;

export default async function PenelitiLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["peneliti"]);

  return (
    <RoleProvider
      initialRole="peneliti"
      initialUser={{
        id: user.id.toString(),
        fullName: user.fullName,
        loginId: user.loginId,
        role: user.role,
      }}
    >
      {children}
    </RoleProvider>
  );
}
