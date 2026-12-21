import { ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"

type ClassItem = {
  name: string
  subject: "Biologi" | "Fisika" | "Kimia"
  students: number
  progress: number
  room: string
}

const CLASSES: ClassItem[] = [
  { name: "VII-C", subject: "Biologi", students: 32, progress: 78, room: "Lab Bio 1" },
  { name: "VIII-A", subject: "Biologi", students: 32, progress: 84, room: "R. 204" },
  { name: "IX-A", subject: "Kimia", students: 30, progress: 71, room: "Lab Kimia" },
  { name: "IX-B", subject: "Fisika", students: 34, progress: 66, room: "Lab Fisika" },
]

const subjectBar: Record<ClassItem["subject"], string> = {
  Biologi: "bg-[#1F994D]",
  Fisika: "bg-[#D4820C]",
  Kimia: "bg-[#316DE1]",
}

const subjectChip: Record<ClassItem["subject"], string> = {
  Biologi: "text-[#1F994D] bg-[#1F994D]/10",
  Fisika: "text-[#D4820C] bg-[#D4820C]/10",
  Kimia: "text-[#316DE1] bg-[#316DE1]/10",
}

export function ClassOverview() {
  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#202938]">Kelas yang Diampu</h2>
          <p className="mt-1 text-sm text-[#737A80]">Progres pembelajaran per kelas.</p>
        </div>
        <span className="rounded-full bg-[#F7F2E9] px-2.5 py-1 text-xs font-medium text-[#737A80]">
          4 kelas
        </span>
      </div>

      <div className="mt-5 space-y-4">
        {CLASSES.map((item) => (
          <div key={item.name + item.subject} className="group">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-[#202938]">{item.name}</p>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      subjectChip[item.subject]
                    )}
                  >
                    {item.subject}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[#737A80]">
                  {item.students} siswa \u00B7 {item.room}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#202938]">{item.progress}%</span>
                <ChevronRight className="size-4 text-[#A8A29A] transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
            <div className="mt-2.5 h-2 rounded-full bg-[#F0EBE3]">
              <div
                className={cn("h-2 rounded-full transition-all", subjectBar[item.subject])}
                style={{ width: `${item.progress}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
