import { ArrowUpRight, Clock } from "lucide-react"

import { cn } from "@/lib/utils"

type Assignment = {
  id: string
  title: string
  className: string
  subject: "Biologi" | "Fisika" | "Kimia"
  due: string
  submitted: string
  status: "Perlu Dinilai" | "Aktif" | "Selesai"
}

const ASSIGNMENTS: Assignment[] = [
  {
    id: "1",
    title: "Laporan Praktikum Fotosintesis",
    className: "VIII-A",
    subject: "Biologi",
    due: "21 Des 2026",
    submitted: "28/32",
    status: "Perlu Dinilai",
  },
  {
    id: "2",
    title: "Latihan Hukum Newton",
    className: "IX-B",
    subject: "Fisika",
    due: "22 Des 2026",
    submitted: "19/30",
    status: "Aktif",
  },
  {
    id: "3",
    title: "Evaluasi Reaksi Kimia",
    className: "IX-A",
    subject: "Kimia",
    due: "20 Des 2026",
    submitted: "30/30",
    status: "Selesai",
  },
  {
    id: "4",
    title: "Observasi Sel Hewan & Tumbuhan",
    className: "VII-C",
    subject: "Biologi",
    due: "23 Des 2026",
    submitted: "14/28",
    status: "Perlu Dinilai",
  },
]

const subjectStyles: Record<Assignment["subject"], string> = {
  Biologi: "bg-[#1F994D]/10 text-[#1F994D] ring-[#1F994D]/20",
  Fisika: "bg-[#D4820C]/10 text-[#D4820C] ring-[#D4820C]/20",
  Kimia: "bg-[#316DE1]/10 text-[#316DE1] ring-[#316DE1]/20",
}

const statusStyles: Record<Assignment["status"], string> = {
  "Perlu Dinilai": "bg-[#D4820C]/10 text-[#D4820C]",
  Aktif: "bg-[#316DE1]/10 text-[#316DE1]",
  Selesai: "bg-[#1F994D]/10 text-[#1F994D]",
}

export function AssignmentsTable() {
  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white">
      <div className="flex items-start justify-between gap-4 border-b border-[#E5DCD3] px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-[#202938]">
            Tugas & Praktikum Terbaru
          </h2>
          <p className="mt-1 text-sm text-[#737A80]">
            Pantau pengumpulan dan status penilaian.
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-medium text-[#316DE1] transition-colors hover:bg-[#316DE1]/5"
        >
          Lihat semua
          <ArrowUpRight className="size-4" />
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b border-[#E5DCD3] text-left text-xs font-semibold tracking-[0.04em] text-[#737A80] uppercase">
              <th className="px-5 py-3">Tugas</th>
              <th className="px-5 py-3">Kelas</th>
              <th className="px-5 py-3">Mapel</th>
              <th className="px-5 py-3">Terkumpul</th>
              <th className="px-5 py-3">Deadline</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8DD]">
            {ASSIGNMENTS.map((item) => (
              <tr key={item.id} className="hover:bg-[#FAF8F4]/70">
                <td className="px-5 py-4">
                  <p className="font-medium text-[#202938]">{item.title}</p>
                </td>
                <td className="px-5 py-4 text-[#737A80]">{item.className}</td>
                <td className="px-5 py-4">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset",
                      subjectStyles[item.subject]
                    )}
                  >
                    {item.subject}
                  </span>
                </td>
                <td className="px-5 py-4 text-[#202938]">{item.submitted}</td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1.5 text-[#737A80]">
                    <Clock className="size-3.5" />
                    {item.due}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span
                    className={cn(
                      "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      statusStyles[item.status]
                    )}
                  >
                    {item.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
