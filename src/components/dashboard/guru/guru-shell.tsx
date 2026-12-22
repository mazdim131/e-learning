"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  BookOpen,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Share2,
  Users,
  X,
} from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { GuruSidebar } from "@/components/dashboard/guru/sidebar"
import { GuruTopbar } from "@/components/dashboard/guru/topbar"
import { ROLE_LABELS } from "@/lib/rbac"
import { cn } from "@/lib/utils"

const MOBILE_NAV = [
  { label: "Dashboard", href: "/guru/dashboard", icon: LayoutDashboard },
  { label: "Kelas & Sesi", href: "/guru/kelas-sesi", icon: Users },
  { label: "Modul & Materi", href: "/guru/modul", icon: BookOpen },
  { label: "Tugas & Praktikum", href: "/guru/tugas", icon: FlaskConical },
  { label: "Analitik Siswa", href: "/guru/analitik", icon: GraduationCap },
  { label: "Berbagi Data Riset", href: "/guru/riset", icon: Share2 },
]

function getTitle(pathname: string) {
  if (pathname.startsWith("/guru/kelas-sesi")) return { title: "Kelas & Sesi", subtitle: "Kelola daftar kelas IPA dan sesi pembelajaran aktif." }
  if (pathname.startsWith("/guru/modul")) return { title: "Modul & Materi", subtitle: "Kelola materi pembelajaran IPA." }
  if (pathname.startsWith("/guru/kelas")) return { title: "Kelas & Siswa", subtitle: "Pantau kelas dan perkembangan siswa." }
  if (pathname.startsWith("/guru/tugas")) return { title: "Tugas & Praktikum", subtitle: "Kelola tugas, praktikum, dan penilaian." }
  if (pathname.startsWith("/guru/analitik")) return { title: "Analitik Siswa", subtitle: "Lihat performa belajar IPA siswa." }
  if (pathname.startsWith("/guru/riset")) return { title: "Berbagi Data Riset", subtitle: "Atur akses dataset anonim untuk peneliti." }
  return { title: "Dashboard Guru", subtitle: "Selamat datang kembali, Pak Ikbal. Berikut ringkasan kelas IPA hari ini." }
}

export function GuruShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const pathname = usePathname()
  const { role } = useRole()
  const { title, subtitle } = getTitle(pathname)
  const [prevPathname, setPrevPathname] = React.useState(pathname)

  if (prevPathname !== pathname) {
    setPrevPathname(pathname)
    if (mobileOpen) setMobileOpen(false)
  }

  React.useEffect(() => {
    if (!mobileOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = original
    }
  }, [mobileOpen])

  return (
    <div className="min-h-dvh bg-[#FAF8F4]">
      <div className="flex min-h-dvh">
        <GuruSidebar />

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Tutup menu"
              className="absolute inset-0 bg-[#202938]/30"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] max-w-[85vw] flex-col border-r border-[#E5DCD3] bg-white shadow-xl">
              <div className="flex items-center justify-between px-5 py-5">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-[#1B6463] text-white shadow-sm">
                    <span className="text-sm font-bold tracking-tight">EG</span>
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold tracking-tight text-[#202938]">EduGuru</p>
                    <p className="text-xs text-[#737A80]">Platform Belajar IPA</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-[#E5DCD3] text-[#737A80]"
                  aria-label="Tutup"
                >
                  <X className="size-4" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto px-4 pb-4">
                {MOBILE_NAV.map((item) => {
                  const Icon = item.icon
                  const active =
                    pathname === item.href ||
                    (item.href !== "/guru/dashboard" && pathname.startsWith(item.href))
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        active ? "bg-[#F0FDFA] text-[#1B6463]" : "text-[#737A80] hover:bg-[#FAF8F4]"
                      )}
                    >
                      <Icon className="size-[18px]" />
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
              <div className="mt-auto border-t border-[#E5DCD3] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-full bg-[#1B6463]/10 text-sm font-semibold text-[#1B6463]">
                    PI
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#202938]">Pak Ikbal</p>
                    <span className="inline-flex rounded-full bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-semibold text-[#1B6463] ring-1 ring-[#1B6463]/15">
                      {ROLE_LABELS[role]}
                    </span>
                  </div>
                  <Link
                    href="/login"
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[#737A80] hover:bg-[#FAF8F4] hover:text-[#DC1E4C]"
                    aria-label="Keluar"
                  >
                    <LogOut className="size-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <GuruTopbar title={title} subtitle={subtitle} onMenuClick={() => setMobileOpen(true)} />
          <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">{children}</main>
        </div>
      </div>
    </div>
  )
}
