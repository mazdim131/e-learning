import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/server";

export const instant = false;

export default async function MuridDashboardPage() {
  await requireRole(["murid"]);
  redirect("/murid/lkpd/lkpd-1");
}
