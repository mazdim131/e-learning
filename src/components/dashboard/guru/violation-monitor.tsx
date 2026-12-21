import { ShieldAlert } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { ViolationMonitorClient, type ViolationRow } from "./violation-monitor-client";

type RawRow = {
  id: string;
  student_name: string;
  module_title: string;
  event_type: string;
  detail: string | null;
  occurred_at: Date;
  class_name: string | null;
};

export async function ViolationMonitor() {
  const user = await requireRole(["guru"]).catch(() => null);
  if (!user) return null;

  let rows: ViolationRow[] = [];
  let tableMissing = false;

  try {
    const result = await prisma.$queryRaw<RawRow[]>`
      SELECT
        v.id::text as id,
        u.full_name as student_name,
        m.title as module_title,
        v.event_type,
        v.detail,
        v.occurred_at,
        cls.name as class_name
      FROM assessment_violations v
      JOIN users u ON u.id = v.student_id
      JOIN assessments a ON a.id = v.assessment_id
      JOIN modules m ON m.id = a.module_id
      LEFT JOIN LATERAL (
        SELECT c.name
        FROM class_members cm
        JOIN classes c ON c.id = cm.class_id
        WHERE cm.student_id = v.student_id
        LIMIT 1
      ) cls ON true
      WHERE m.owner_id = ${user.id}
      ORDER BY v.occurred_at DESC
      LIMIT 500
    `;

    rows = result.map((r) => ({
      id: r.id,
      student_name: r.student_name,
      module_title: r.module_title,
      event_type: r.event_type,
      detail: r.detail,
      occurred_at: r.occurred_at.toISOString(),
      class_name: r.class_name ?? "Tanpa Kelas",
    }));
  } catch {
    // table may not exist yet
    tableMissing = true;
  }

  const totalCount = rows.length;

  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#DC1E4C]/10 text-[#DC1E4C]">
            <ShieldAlert className="size-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#202938]">Pelanggaran Ujian</h2>
            <p className="mt-1 text-sm text-[#737A80]">Deteksi keluar halaman/tab/fullscreen/copy-paste saat murid mengerjakan assessment. Dikelompokkan per kelas.</p>
          </div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${totalCount > 0 ? "bg-red-50 text-[#DC1E4C]" : "bg-[#F3EFE6] text-[#6B7280]"}`}>
          {totalCount} pelanggaran
        </span>
      </div>

      {tableMissing ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Tabel <code>assessment_violations</code> belum ada di database. Jalankan SQL setup yang diberikan agar fitur pencatatan pelanggaran aktif.
        </div>
      ) : rows.length === 0 ? (
        <div className="mt-4 rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] px-4 py-6 text-center text-sm text-[#737A80]">
          Belum ada pelanggaran tercatat.
        </div>
      ) : (
        <ViolationMonitorClient rows={rows} />
      )}
    </div>
  );
}
