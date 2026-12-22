"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { BarChart3, Download, FileSpreadsheet, LogOut, LoaderCircle } from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { ROLE_LABELS } from "@/lib/rbac"

export default function PenelitiDashboardPage() {
  const { setRole } = useRole()
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleLogout() {
    if (loading) return
    setLoading(true)
    try {
      await fetch("/api/auth/logout", { method: "POST", cache: "no-store" })
    } catch {
      // tetap lanjut redirect
    } finally {
      router.replace("/login")
      router.refresh()
      setTimeout(() => { window.location.href = "/login" }, 800)
    }
  }

  return (
    <main className="min-h-dvh bg-[#F7F2E9] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#1B6463]">Area Peneliti</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#202938] sm:text-3xl">Dashboard Peneliti</h1>
            <p className="mt-2 text-sm leading-6 text-[#737A80]">Akses analitik anonim, tren pemahaman sains, dan ekspor dataset (read-only).</p>
          </div>
          <button type="button" onClick={handleLogout} disabled={loading} className="inline-flex w-fit items-center gap-2 self-start rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#737A80] hover:text-[#DC1E4C] disabled:opacity-60">
            {loading ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}
            {loading ? "Keluar..." : "Keluar"}
          </button>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: "Analitik Anonim", icon: BarChart3, color: "text-[#1B6463] bg-[#1B6463]/10" },
            { label: "Instrumen Riset", icon: FileSpreadsheet, color: "text-[#316DE1] bg-[#316DE1]/10" },
            { label: "Ekspor Dataset", icon: Download, color: "text-[#D4820C] bg-[#D4820C]/10" },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.label} className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
                <div className={`flex size-10 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon className="size-5" />
                </div>
                <p className="mt-4 font-medium text-[#202938]">{item.label}</p>
                <p className="mt-1 text-sm text-[#737A80]">Placeholder rute terlindungi RBAC (read-only).</p>
              </div>
            )
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-[#E5DCD3] bg-white p-5">
          <p className="text-sm text-[#737A80]">Peran aktif: <span className="font-semibold text-[#202938]">{ROLE_LABELS.peneliti}</span></p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => setRole("guru")} className="rounded-lg bg-[#1B6463] px-3 py-2 text-sm font-medium text-white hover:bg-[#2C735D]">Kembali ke Dashboard Guru</button>
            <button onClick={() => setRole("murid")} className="rounded-lg border border-[#E5DCD3] bg-white px-3 py-2 text-sm font-medium text-[#202938] hover:bg-[#FAF8F4]">Lihat sebagai Murid</button>
          </div>
        </div>
      </div>
    </main>
  )
}
