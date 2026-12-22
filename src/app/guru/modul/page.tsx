import { requireRole } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import ModulClient, { type ModuleRow } from "./modul-client";

export const instant = false;

export default async function GuruModulPage() {
  const user = await requireRole(["guru"]);

  let modules: ModuleRow[] = [];
  let dbError: string | null = null;
  try {
    const rows = await prisma.module.findMany({
      where: { ownerId: user.id },
      include: {
        resources: { orderBy: { createdAt: "desc" } },
        _count: { select: { resources: true, assessments: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    modules = rows.map((m) => ({
      id: m.id.toString(),
      title: m.title,
      description: m.description,
      status: m.status,
      createdAt: m.createdAt.toISOString(),
      resourceCount: m._count.resources,
      assessmentCount: m._count.assessments,
      resources: m.resources.map((r) => ({
        id: r.id.toString(),
        title: r.title ?? "(tanpa judul)",
        kind: r.kind ?? "file",
        storagePath: r.storagePath,
        fileName: r.fileName,
      })),
    }));
  } catch {
    dbError = "Gagal memuat modul dari database. Pastikan tabel modules/resources sudah ada di DB.";
  }

  return <ModulClient initialModules={modules} dbError={dbError} />;
}
