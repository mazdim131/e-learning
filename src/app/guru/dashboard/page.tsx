import { AssignmentsTable } from "@/components/dashboard/guru/assignments-table"
import { ClassOverview } from "@/components/dashboard/guru/class-overview"
import { PerformanceChart } from "@/components/dashboard/guru/performance-chart"
import { QuickActions } from "@/components/dashboard/guru/quick-actions"
// import { ResearchShareCard } from "@/components/dashboard/guru/research-share-card"
import { StatCards } from "@/components/dashboard/guru/stat-cards"
import { ViolationMonitor } from "@/components/dashboard/guru/violation-monitor"

export const instant = false

export default function GuruDashboardPage() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#1B6463]">Ringkasan hari ini</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-[#202938] sm:text-2xl">
            Pantau pembelajaran IPA dengan lebih mudah
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#737A80]">
            Lihat progres kelas, nilai siswa, dan tugas yang perlu ditindaklanjuti.
          </p>
        </div>
        {/* <div className="inline-flex w-fit shrink-0 items-center self-start rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-xs text-[#737A80] sm:text-sm">
          Semester Genap · 2025/2026
        </div> */}
      </div>

      <StatCards />

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <PerformanceChart />
        </div>
        <div className="min-w-0">
          <ClassOverview />
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <AssignmentsTable />
        </div>
        <div className="min-w-0 space-y-4 sm:space-y-6">
          <QuickActions />
          {/* <ResearchShareCard /> */}
        </div>
      </div>

      <ViolationMonitor />
    </div>
  )
}
