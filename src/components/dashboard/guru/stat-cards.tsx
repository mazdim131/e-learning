import {
  BookOpenCheck,
  ClipboardCheck,
  TrendingUp,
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
  let totalModules = 0
  let totalAssessments = 0
  let pendingAssessments = 0

  if (user) {
    try {
      const [s, m, a, p] = await Promise.all([
        prisma.user.count({
          where: {
            role: "student",
            isActive: true,
            ...(user.schoolId ? { OR: [{ schoolId: user.schoolId }, { schoolId: null }] } : {}),
          },
        }),
        prisma.module.count({ where: { ownerId: user.id } }),
        prisma.assessment.count({ where: { module: { ownerId: user.id } } }),
        prisma.assessment.count({ where: { module: { ownerId: user.id }, status: { in: ["draft", "published"] } } }),
      ])
      totalStudents = s
      totalModules = m
      totalAssessments = a
      pendingAssessments = p
    } catch {
      // keep zeros
    }
  }

  const stats: StatCard[] = [
    {
      label: "Total Siswa",
      value: String(totalStudents),
      note: "Akun siswa aktif terdaftar",
      icon: Users,
      tone: "primary",
    },
    {
      label: "Total Modul",
      value: String(totalModules),
      note: "Modul/materi milik guru",
      icon: BookOpenCheck,
      tone: "blue",
    },
    // {
    //   label: "Tugas / Assessment",
    //   value: String(totalAssessments),
    //   note: `${pendingAssessments} draft/aktif`,
    //   icon: ClipboardCheck,
    //   tone: "amber",
    // },
    {
      label: "Ringkasan",
      value: totalModules + totalAssessments > 0 ? "Aktif" : "Mulai",
      note: "Data diambil dari database",
      icon: TrendingUp,
      tone: "default",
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
