"use client"

import Link from "next/link"
import { BookOpen, FlaskConical, GraduationCap, LogOut } from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { ROLE_LABELS } from "@/lib/rbac"

export default function MuridDashboardPage() {
  const { setRole } = useRole()
  return (
    <main className="min-h-dvh bg-[#F7F2E9] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[#1B6463]">Area Murid</p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#202938] sm:text-3xl">Dashboard Murid</h1>
            <p className="mt-2 text-sm leading-6 text-[#737A80]">Akses modul belajar, tugas, praktikum virtual, dan progres pribadi.</p>
          </div>
          <Link href="/login" className="inline-flex w-fit items-center gap-2 self-start rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#737A80] hover:text-[#DC1E4C]">
            <LogOut className="size-4" /> Keluar
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: "Modul Belajar", icon: BookOpen, color: "text-[#316DE1] bg-[#316DE1]/10" },
            { label: "Tugas & Praktikum", icon: FlaskConical, color: "text-[#D4820C] bg-[#D4820C]/10" },
            { label: "Progres Saya", icon: GraduationCap, color: "text-[#1F994D] bg-[#1F994D]/10" },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div key={item.label} className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
                <div className={`flex size-10 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon className="size-5" />
                </div>
                <p className="mt-4 font-medium text-[#202938]">{item.label}</p>
                <p className="mt-1 text-sm text-[#737A80]">Halaman ini adalah placeholder rute terlindungi RBAC.</p>
              </div>
            )
          })}
        </div>

        <div className="mt-6 rounded-2xl border border-[#E5DCD3] bg-white p-5">
          <p className="text-sm text-[#737A80]">Peran aktif: <span className="font-semibold text-[#202938]">{ROLE_LABELS.murid}</span></p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={() => setRole("guru")} className="rounded-lg bg-[#1B6463] px-3 py-2 text-sm font-medium text-white hover:bg-[#2C735D]">Kembali ke Dashboard Guru</button>
            <button onClick={() => setRole("peneliti")} className="rounded-lg border border-[#E5DCD3] bg-white px-3 py-2 text-sm font-medium text-[#202938] hover:bg-[#FAF8F4]">Lihat sebagai Peneliti</button>
          </div>
        </div>
      </div>
    </main>
  )
}
