import { requireRole } from "@/lib/auth/server";
import EditKartuInfoClient from "./edit-kartu-info-client";

export const instant = false;

export default async function GuruKartuInfoPage() {
  await requireRole(["guru"]);
  return <EditKartuInfoClient />;
}
