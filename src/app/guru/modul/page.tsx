import { requireRole } from "@/lib/auth/server";
import EditLkpdClient from "./edit-lkpd-client";

export const instant = false;

export default async function GuruModulPage() {
  await requireRole(["guru"]);
  return <EditLkpdClient />;
}
