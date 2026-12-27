import { ChevronRight } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

const palette = [
  { bar: "bg-[#1F994D]", chip: "text-[#1F994D] bg-[#1F994D]/10" },
  { bar: "bg-[#D4820C]", chip: "text-[#D4820C] bg-[#D4820C]/10" },
  { bar: "bg-[#316DE1]", chip: "text-[#316DE1] bg-[#316DE1]/10" },
  { bar: "bg-[#0F766E]", chip: "text-[#0F766E] bg-[#0F766E]/10" },
];

type Row = { id: string; name: string; subject: string; students: number; progress: number };

export async function ClassOverview() {
  const user = await requireRole(["guru"]).catch(() => null);

  let classes: Row[] = [];

  if (user) {
    try {
      const rows = await prisma.class.findMany({
        where: { teacherId: user.id },
        include: {
          gradeLevel: { select: { name: true } },
          _count: { select: { members: true } },
          members: { select: { studentId: true } },
        },
        orderBy: { createdAt: "desc" },
      });

      const totalAssessments = await prisma.assessment.count({
        where: { module: { ownerId: user.id }, status: "published" },
      });

      classes = [];
      for (const c of rows) {
        const studentIds = c.members.map((m) => m.studentId);
        let progress = 0;
        if (studentIds.length > 0 && totalAssessments > 0) {
          const submitted = await prisma.assessmentAttempt.count({
            where: {
              studentId: { in: studentIds },
              submittedAt: { not: null },
              assessment: { module: { ownerId: user.id }, status: "published" },
            },
          });
          const denom = studentIds.length * totalAssessments;
          progress = Math.min(100, Math.round((submitted / denom) * 100));
        }

        classes.push({
          id: c.id.toString(),
          name: c.name,
          subject: c.gradeLevel?.name ?? "Kelas",
          students: c._count.members,
          progress,
        });
      }
    } catch {
      classes = [];
    }
  }

  return (
    <div></div>
    // <div className="rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:p-5">
    //   <div className="flex items-start justify-between gap-3">
    //     <div>
    //       <h2 className="text-base font-semibold text-[#202938]">Kelas yang Diampu</h2>
    //       <p className="mt-1 text-sm text-[#737A80]">Progres pengerjaan assessment per kelas.</p>
    //     </div>
    //     <span className="rounded-full bg-[#F7F2E9] px-2.5 py-1 text-xs font-medium text-[#737A80]">
    //       {classes.length} kelas
    //     </span>
    //   </div>

    //   <div className="mt-5 space-y-4">
    //     {classes.length === 0 ? (
    //       <p className="text-sm text-[#737A80]">Belum ada kelas. Tambahkan kelas di menu Kelas &amp; Sesi.</p>
    //     ) : (
    //       classes.map((item, idx) => {
    //         const tone = palette[idx % palette.length];
    //         return (
    //           <div key={item.id} className="group">
    //             <div className="flex items-center justify-between gap-3">
    //               <div className="min-w-0">
    //                 <div className="flex items-center gap-2">
    //                   <p className="text-sm font-semibold text-[#202938]">{item.name}</p>
    //                   {/* <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tone.chip}`}>
    //                     {item.subject}
    //                   </span> */}
    //                 </div>
    //                 <p className="mt-0.5 text-xs text-[#737A80]">{item.students} siswa</p>
    //               </div>
    //               <div className="flex items-center gap-2">
    //                 <span className="text-sm font-medium text-[#202938]">{item.progress}%</span>
    //                 <ChevronRight className="size-4 text-[#A8A29A] transition-transform group-hover:translate-x-0.5" />
    //               </div>
    //             </div>
    //             <div className="mt-2.5 h-2 rounded-full bg-[#F0EBE3]">
    //               <div className={`h-2 rounded-full transition-all ${tone.bar}`} style={{ width: `${item.progress}%` }} />
    //             </div>
    //           </div>
    //         );
    //       })
    //     )}
    //   </div>
    // </div>
  );
}
