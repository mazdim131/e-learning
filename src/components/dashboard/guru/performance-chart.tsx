import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { PerformanceChartClient, type PerformancePoint } from "./performance-chart-client";

export async function PerformanceChart() {
  const user = await requireRole(["guru"]).catch(() => null);

  let data: PerformancePoint[] = [];

  if (user) {
    try {
      const assessments = await prisma.assessment.findMany({
        where: { module: { ownerId: user.id } },
        include: {
          module: { select: { title: true } },
          attempts: { select: { totalScore: true, submittedAt: true } },
        },
        orderBy: { id: "asc" },
        take: 8,
      });

      data = assessments.map((a, idx) => {
        const scores = a.attempts
          .map((at) => (at.totalScore != null ? Number(at.totalScore) : null))
          .filter((v): v is number => v !== null);
        const avg = scores.length > 0 ? Math.round((scores.reduce((s, v) => s + v, 0) / scores.length) * 10) / 10 : 0;
        const submitted = a.attempts.filter((at) => at.submittedAt != null).length;
        const label = a.module.title.length > 10 ? `${a.module.title.slice(0, 10)}…` : a.module.title;
        return {
          name: `A${idx + 1}`,
          fullName: `${a.module.title} (${a.type ?? "assessment"})`,
          nilai: avg,
          submit: submitted,
        };
      });
    } catch {
      data = [];
    }
  }

  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#202938]">Ringkasan Nilai Assessment</h2>
          <p className="mt-1 text-sm text-[#737A80]">
            Rata-rata nilai dan jumlah submit per assessment (data nyata).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#737A80]">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#1F994D]" />
            Rata-rata nilai
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[#316DE1]" />
            Jumlah submit
          </span>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#E5DCD3] bg-[#FAF8F4] px-4 py-10 text-center text-sm text-[#737A80]">
          Belum ada data assessment/nilai. Data grafik akan muncul setelah ada assessment dan attempt siswa.
        </div>
      ) : (
        <PerformanceChartClient data={data} />
      )}
    </div>
  );
}
