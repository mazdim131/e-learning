import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/server";
import { getSessionControlsAction } from "@/app/guru/kelas/session-actions";

export const instant = false;

export default async function MuridDashboardPage() {
  await requireRole(["murid"]);
  const controls = await getSessionControlsAction().catch(() => []);
  const lkpdIds = ["lkpd-1", "lkpd-2", "lkpd-3", "lkpd-4"];
  const firstOpen = lkpdIds.find((id) => {
    const found = controls.find((c) => c.id === id);
    return found ? !!found.isOpen : true;
  });
  redirect(firstOpen ? `/murid/lkpd/${firstOpen}` : "/murid/lkpd/lkpd-1");
}
