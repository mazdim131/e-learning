import Link from "next/link"
import { ArrowUpRight, Clock } from "lucide-react"
import { prisma } from "@/lib/db"
import { requireRole } from "@/lib/auth/server"

const statusStyles: Record<string, string> = {
  draft: "bg-[#737A80]/10 text-[#737A80]",
  published: "bg-[#316DE1]/10 text-[#316DE1]",
  closed: "bg-[#1F994D]/10 text-[#1F994D]",
}

const statusLabel: Record<string, string> = {
  draft: "Draft",
  published: "Aktif",
  closed: "Selesai",
}

export async function AssignmentsTable() {
  const user = await requireRole(["guru"]).catch(() => null)

  let rows: { id: string; title: string; type: string; phase: string; status: string }[] = []
  if (user) {
    try {
      const data = await prisma.assessment.findMany({
        where: { module: { ownerId: user.id } },
        include: { module: { select: { title: true } } },
        orderBy: { id: "desc" },
        take: 8,
      })
      rows = data.map((a) => ({
        id: a.id.toString(),
        title: a.module.title,
        type: a.type ?? "tugas",
        phase: a.phase ?? "-",
        status: a.status,
      }))
    } catch {
      rows = []
    }
  }

  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white">
      <div className="flex flex-col gap-3 border-b border-[#E5DCD3] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#202938]">
            Tugas & Assessment Terbaru
          </h2>
          <p className="mt-1 text-sm text-[#737A80]">
            Data nyata dari modul/assessment yang kamu buat.
          </p>
        </div>
        <Link
          href="/guru/tugas"
          className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#316DE1] transition-colors hover:bg-[#316DE1]/5"
        >
          Lihat semua
          <ArrowUpRight className="size-4" />
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-[#737A80]">
          Belum ada tugas/assessment. <Link href="/guru/tugas" className="font-medium text-[#316DE1] underline-offset-4 hover:underline">Buat sekarang</Link>.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5DCD3] text-left text-xs font-semibold tracking-[0.04em] text-[#737A80] uppercase">
                <th className="whitespace-nowrap px-5 py-3">Modul / Tugas</th>
                <th className="whitespace-nowrap px-5 py-3">Tipe</th>
                <th className="whitespace-nowrap px-5 py-3">Fase</th>
                <th className="whitespace-nowrap px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DD]">
              {rows.map((item) => (
                <tr key={item.id} className="hover:bg-[#FAF8F4]/70">
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#202938]">{item.title}</p>
                  </td>
                  <td className="px-5 py-4 text-[#737A80] capitalize">{item.type}</td>
                  <td className="px-5 py-4 text-[#737A80] capitalize">{item.phase}</td>
                  <td className="px-5 py-4">
                    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusStyles[item.status] ?? statusStyles.draft}`}>
                      {statusLabel[item.status] ?? item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
