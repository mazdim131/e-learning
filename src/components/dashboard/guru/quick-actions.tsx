import Link from "next/link"
import {
  ClipboardCheck,
  FilePlus2,
  FlaskConical,
  UserPlus,
} from "lucide-react"
import { div } from "three/src/nodes/math/OperatorNode.js"

const actions = [
  {
    label: "Buat Modul Baru",
    description: "Tambah materi IPA",
    icon: FilePlus2,
    tone: "bg-[#1B6463]/10 text-[#1B6463]",
    href: "/guru/modul",
  },
  {
    label: "Kelola Modul & Materi",
    description: "Video, PDF, PPT",
    icon: FlaskConical,
    tone: "bg-[#D4820C]/10 text-[#D4820C]",
    href: "/guru/modul",
  },
  {
    label: "Tambah Siswa",
    description: "Tambah ke kelas",
    icon: UserPlus,
    tone: "bg-[#1F994D]/10 text-[#1F994D]",
    href: "/guru/kelas",
  },
  {
    label: "Tes Ennis (Pre/Post)",
    description: "SpeedGrader & skor indikator",
    icon: ClipboardCheck,
    tone: "bg-[#316DE1]/10 text-[#316DE1]",
    href: "/guru/tes-ennis",
  },
]

export function QuickActions() {
  return (
    <div></div>
    // <div className="rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:p-5">
    //   <h2 className="text-base font-semibold text-[#202938]">Aksi Cepat</h2>
    //   <p className="mt-1 text-sm text-[#737A80]">Tindakan yang sering digunakan.</p>
    //   <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
    //     {actions.map((action) => {
    //       const Icon = action.icon
    //       return (
    //         <Link
    //           key={action.label}
    //           href={action.href}
    //           className="flex items-start gap-3 rounded-xl border border-[#E5DCD3] bg-[#FAF8F4] p-3 text-left transition-colors hover:border-[#1B6463]/25 hover:bg-[#F7F2E9]"
    //         >
    //           <div className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${action.tone}`}>
    //             <Icon className="size-4" />
    //           </div>
    //           <div className="min-w-0">
    //             <p className="text-sm font-medium text-[#202938]">{action.label}</p>
    //             <p className="mt-0.5 text-[11px] leading-4 text-[#737A80]">{action.description}</p>
    //           </div>
    //         </Link>
    //       )
    //     })}
    //   </div>
    // </div>
  )
}
