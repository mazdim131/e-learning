import { requireRole } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import KelasSesiClient, { type DbStudent } from "./kelas-sesi-client";
import { ClassManager, type ClassRow } from "./class-manager";
import { getSessionControlsAction } from "./session-actions";
import { ExportProgressButtons } from "./export-progress";

export const instant = false;

export default async function KelasSesiPage() {
  const user = await requireRole(["guru"]);

  let students: DbStudent[] = [];
  let classes: ClassRow[] = [];
  let sessionControls: { id: string; isOpen: boolean }[] = [];
  let dbError: string | null = null;

  try {
    const [rows, classRows, controls] = await Promise.all([
      prisma.user.findMany({
        where: {
          role: "student",
          ...(user.schoolId ? { OR: [{ schoolId: user.schoolId }, { schoolId: null }] } : {}),
        },
        select: {
          id: true,
          loginId: true,
          fullName: true,
          anonCode: true,
          isActive: true,
          classMemberships: { select: { classId: true, groupName: true, class: { select: { name: true } } }, take: 1 },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.class.findMany({
        where: { teacherId: user.id },
        include: { _count: { select: { members: true } } },
        orderBy: { createdAt: "desc" },
      }),
      getSessionControlsAction(),
    ]);

    students = rows.map((s) => ({
      id: s.id.toString(),
      loginId: s.loginId,
      fullName: s.fullName,
      anonCode: s.anonCode ?? "",
      isActive: s.isActive,
      classId: s.classMemberships[0]?.classId.toString() ?? "",
      className: s.classMemberships[0]?.class.name ?? "",
      groupName: s.classMemberships[0]?.groupName ?? "",
    }));

    classes = classRows.map((c) => ({
      id: c.id.toString(),
      name: c.name,
      academicYear: c.academicYear,
      studentCount: c._count.members,
    }));
    sessionControls = controls;
  } catch {
    dbError = "Koneksi database belum berhasil. Periksa DATABASE_URL di .env lalu jalankan ulang server.";
    try { sessionControls = await getSessionControlsAction(); } catch { sessionControls = []; }
  }

  return (
    <div className="space-y-6">
      <KelasSesiClient initialStudents={students} classes={classes} dbError={dbError} initialSessionControls={sessionControls} />
      <ExportProgressButtons />
      <ClassManager initialClasses={classes} />
    </div>
  );
}
