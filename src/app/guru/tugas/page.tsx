import { requireRole } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import TugasClient, { type AssessmentRow, type ModuleOption } from "./tugas-client";

export const instant = false;

export default async function GuruTugasPage() {
  const user = await requireRole(["guru"]);

  let assessments: AssessmentRow[] = [];
  let modules: ModuleOption[] = [];
  let dbError: string | null = null;

  try {
    const [aRows, mRows] = await Promise.all([
      prisma.assessment.findMany({
        where: { module: { ownerId: user.id } },
        include: {
          module: { select: { title: true } },
          _count: { select: { items: true } },
        },
        orderBy: { id: "desc" },
      }),
      prisma.module.findMany({
        where: { ownerId: user.id },
        select: { id: true, title: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    assessments = aRows.map((a) => ({
      id: a.id.toString(),
      moduleTitle: a.module.title,
      type: a.type ?? "tugas",
      phase: a.phase ?? "-",
      status: a.status,
      questionCount: a._count.items,
    }));
    modules = mRows.map((m) => ({ id: m.id.toString(), title: m.title }));
  } catch {
    dbError = "Gagal memuat data tugas/assessment dari database.";
  }

  return <TugasClient initialAssessments={assessments} modules={modules} dbError={dbError} />;
}
