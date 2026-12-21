import { AssignmentsTable } from "@/components/dashboard/guru/assignments-table"
import { ClassOverview } from "@/components/dashboard/guru/class-overview"
import { PerformanceChart } from "@/components/dashboard/guru/performance-chart"
import { QuickActions } from "@/components/dashboard/guru/quick-actions"
import { ResearchShareCard } from "@/components/dashboard/guru/research-share-card"
import { StatCards } from "@/components/dashboard/guru/stat-cards"

export default function GuruDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#1B6463]">Ringkasan hari ini</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#202938]">
            Pantau pembelajaran IPA dengan lebih mudah
          </h1>
          <p className="mt-1.5 text-sm text-[#737A80]">
            Lihat progres kelas, nilai siswa, dan tugas yang perlu ditindaklanjuti.
          </p>
        </div>
        <div className="inline-flex items-center self-start rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#737A80]">
          Semester Genap · 2025/2026
        </div>
      </div>

      <StatCards />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PerformanceChart />
        </div>
        <ClassOverview />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <AssignmentsTable />
        </div>
        <div className="space-y-6">
          <QuickActions />
          <ResearchShareCard />
        </div>
      </div>
    </div>
  )
}
