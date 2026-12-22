import { requireRole } from "@/lib/auth/server";
import PretestClient from "./pretest-client";

export const instant = false;

export default async function PretestPage() {
  const user = await requireRole(["murid"]);
  return <PretestClient user={{ id: user.id.toString(), name: user.fullName }} />;
}
