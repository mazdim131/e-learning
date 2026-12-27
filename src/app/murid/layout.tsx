import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/server";
import { RoleProvider } from "@/components/auth/role-context";
import { MuridNavbar } from "@/components/murid/murid-navbar";
import { getSessionControlsAction } from "@/app/guru/kelas/session-actions";
import { ViolationGuard } from "@/components/auth/violation-guard";

export const instant = false;

export const metadata: Metadata = {
  title: "E-Modul IPA",
};

export default async function MuridLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["murid"]);
  const sessionControls = await getSessionControlsAction().catch(() => []);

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
      <div className="min-h-dvh bg-[#FAF8F4]">
        <ViolationGuard />
        <MuridNavbar userName={user.fullName} sessionControls={sessionControls} />
        {children}
      </div>
    </RoleProvider>
  );
}
