import { requireRole } from "@/lib/auth/server";
import { RoleProvider } from "@/components/auth/role-context";

export const instant = false;

export default async function MuridLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["murid"]);

  return (
    <RoleProvider
      initialRole="murid"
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
