import {
  ArrowUpRight,
  BookOpenCheck,
  ClipboardCheck,
  TrendingUp,
  Users,
} from "lucide-react"

import { cn } from "@/lib/utils"

type StatCard = {
  label: string
  value: string
  note: string
  icon: React.ComponentType<{ className?: string }>
  tone: "primary" | "default" | "amber" | "blue"
}

const STATS: StatCard[] = [
  {
    label: "Total Siswa",
    value: "128",
    note: "+6 siswa baru bulan ini",
    icon: Users,
    tone: "primary",
  },
  {
    label: "Rata-rata Nilai IPA",
    value: "82,4",
    note: "Naik 3,2 poin dari minggu lalu",
    icon: TrendingUp,
    tone: "default",
  },
  {
    label: "Tugas Perlu Dinilai",
    value: "8",
    note: "3 tugas praktikum menunggu",
    icon: ClipboardCheck,
    tone: "amber",
  },
  {
    label: "Modul Aktif",
    value: "12",
    note: "Biologi, Fisika, Kimia",
    icon: BookOpenCheck,
    tone: "blue",
  },
]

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

export function StatCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
      {STATS.map((stat) => {
        const Icon = stat.icon
        const tone = toneStyles[stat.tone]
        return (
          <div
            key={stat.label}
            className={cn("rounded-2xl border p-4 sm:p-5", tone.card)}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={cn("text-sm font-medium", tone.label)}>{stat.label}</p>
                <p className={cn("mt-3 text-3xl font-semibold tracking-tight", tone.value)}>
                  {stat.value}
                </p>
              </div>
              <div
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  tone.icon
                )}
              >
                <Icon className="size-5" />
              </div>
            </div>
            <div className={cn("mt-4 flex items-center gap-1.5 text-xs font-medium", tone.note)}>
              <ArrowUpRight className="size-3.5" />
              <span>{stat.note}</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
