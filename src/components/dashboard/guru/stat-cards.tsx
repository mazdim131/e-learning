import {
  BookOpenCheck,
  School,
  HandHelping,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { prisma } from "@/lib/db"
import { requireRole } from "@/lib/auth/server"

type StatCard = {
  label: string
  value: string
  note: string
  icon: React.ComponentType<{ className?: string }>
  tone: "primary" | "default" | "amber" | "blue"
}

const toneStyles: Record<
  StatCard["tone"],
  { card: string; icon: string; note: string; label: string; value: string }
> = {
  primary: {
    card: "bg-[#1B6463] border-[#1B6463] text-white shadow-[0_10px_30px_-18px_rgba(27,100,99,0.7)]",
    icon: "bg-white/15 text-white",
    note: "text-white/80",
    label: "text-white/80",
    value: "text-white",
  },
  default: {
    card: "bg-white border-[#E5DCD3]",
    icon: "bg-[#1F994D]/10 text-[#1F994D]",
    note: "text-[#1F994D]",
    label: "text-[#737A80]",
    value: "text-[#202938]",
  },
  amber: {
    card: "bg-white border-[#E5DCD3]",
    icon: "bg-[#D4820C]/10 text-[#D4820C]",
    note: "text-[#D4820C]",
    label: "text-[#737A80]",
    value: "text-[#202938]",
  },
  blue: {
    card: "bg-white border-[#E5DCD3]",
    icon: "bg-[#316DE1]/10 text-[#316DE1]",
    note: "text-[#316DE1]",
    label: "text-[#737A80]",
    value: "text-[#202938]",
  },
}

export async function StatCards() {
  const user = await requireRole(["guru"]).catch(() => null)

  let totalStudents = 0
  let totalClasses = 0
  let lkpdSelesai = 0
  let perluPendampingan = 0

  if (user) {
    try {
      const [students, classes, publishedWorks, draftOnlyWorks] = await Promise.all([
        prisma.user.findMany({
          where: {
            role: "student",
            isActive: true,
            ...(user.schoolId ? { OR: [{ schoolId: user.schoolId }, { schoolId: null }] } : {}),
          },
          select: { loginId: true, fullName: true },
        }),
        prisma.class.count({ where: { teacherId: user.id } }).catch(() => 0),
        prisma.groupWork.count({ where: { publishedVersion: { gt: 0 } } }).catch(() => 0),
        prisma.groupWork.count({ where: { draftVersion: { gt: 0 }, publishedVersion: 0 } }).catch(() => 0),
      ])
      totalStudents = students.filter((st) => {
        const s = `${st.loginId} ${st.fullName}`.toLowerCase();
        return !(s.includes("demo-murid") || s.includes("demo murid") || st.loginId.toLowerCase() === "demo");
      }).length
      totalClasses = classes
      lkpdSelesai = publishedWorks
      perluPendampingan = draftOnlyWorks
    } catch {
      // keep zeros
    }
  }

  const stats: StatCard[] = [
    {
      label: "Total Murid Aktif",
      value: String(totalStudents),
      note: "Akun murid aktif terdaftar",
      icon: Users,
      tone: "primary",
    },
    {
      label: "Total Kelas",
      value: String(totalClasses),
      note: "Kelas yang terdaftar",
      icon: School,
      tone: "blue",
    },
    {
      label: "LKPD Terselesaikan",
      value: String(lkpdSelesai),
      note: lkpdSelesai > 0 ? "Karya kelompok terpublikasi" : "Belum ada karya terpublikasi",
      icon: BookOpenCheck,
      tone: "default",
    },
    {
      label: "Perlu Pendampingan",
      value: String(perluPendampingan),
      note: "Tidak ada respons final (draft belum dipublikasi)",
      icon: HandHelping,
      tone: "amber",
    },
  ]

  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon
        const tone = toneStyles[stat.tone]
        return (
          <div
            key={stat.label}
            className={cn("rounded-2xl border p-4 sm:p-5", tone.card)}
          >
            <div className="flex items-start justify-between gap-4">
              <div className={cn("flex size-10 items-center justify-center rounded-xl", tone.icon)}>
                <Icon className="size-5" />
              </div>
            </div>
            <div className="mt-4">
              <p className={cn("text-sm", tone.label)}>{stat.label}</p>
              <p className={cn("mt-1 text-2xl font-semibold tracking-tight", tone.value)}>{stat.value}</p>
              <p className={cn("mt-2 text-xs font-medium", tone.note)}>{stat.note}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
