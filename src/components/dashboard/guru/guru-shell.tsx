"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  BookOpen,
  ClipboardCheck,
  Database,
  FlaskConical,
  LayoutDashboard,
  ListChecks,
  LogOut,
  LoaderCircle,
  SlidersHorizontal,
  X,
} from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { GuruSidebar } from "@/components/dashboard/guru/sidebar"
import { GuruTopbar } from "@/components/dashboard/guru/topbar"
import { ROLE_LABELS } from "@/lib/rbac"
import { cn } from "@/lib/utils"

type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  hidden?: boolean
}

function getTitle(pathname: string) {
  if (pathname.startsWith("/guru/kelas"))
    return { title: "Kelas & Sesi", subtitle: "Atur akses sesi pembelajaran, paket soal Ennis, akun murid, dan persetujuan etika riset." }
  if (pathname.startsWith("/guru/tes-ennis"))
    return { title: "Tes Ennis", subtitle: "Kelola instrumen dan hasil tes berpikir kritis Ennis." }
  if (pathname.startsWith("/guru/riset"))
    return { title: "Ekspor & Pengaturan", subtitle: "Kelola ekspor data dan pengaturan penelitian." }
  if (pathname.startsWith("/guru/modul"))
    return { title: "Modul & Materi", subtitle: "Kelola materi pembelajaran IPA." }
  if (pathname.startsWith("/guru/tugas"))
    return { title: "Tugas & Praktikum", subtitle: "Kelola tugas, praktikum, dan penilaian." }
  if (pathname.startsWith("/guru/analitik"))
    return { title: "Analitik Siswa", subtitle: "Lihat performa belajar IPA siswa." }
  return { title: "Pemantauan", subtitle: "Pantau progres pembelajaran dan aktivitas kelas." }
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function GuruShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const pathname = usePathname()
  const router = useRouter()
  const { role, user } = useRole()
  const { title, subtitle } = getTitle(pathname)
  const [prevPathname, setPrevPathname] = React.useState(pathname)
  const [loggingOut, setLoggingOut] = React.useState(false)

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

  const navItems: NavItem[] = [
    { label: "Pemantauan", href: "/guru/dashboard", icon: LayoutDashboard },
    { label: "Modul & Materi", href: "/guru/modul", icon: BookOpen },
    { label: "Tugas & Assessment", href: "/guru/tugas", icon: ListChecks },
    { label: "Kelas & Sesi", href: "/guru/kelas", icon: SlidersHorizontal },
    { label: "Tes Ennis", href: "/guru/tes-ennis", icon: ClipboardCheck },
    { label: "Ekspor & Pengaturan", href: "/guru/riset", icon: Database, hidden: role === "guru" },
  ]

  const rolePill = role === "peneliti" ? "PENELITI" : role === "guru" ? "GURU" : "MURID"
  const profileName = user?.fullName ?? "Akun Guru"
  const profileSubtitle = role === "peneliti" ? "Peneliti & Guru" : ROLE_LABELS[role]
  const initials = getInitials(profileName)

  async function handleLogout() {
    if (loggingOut) return
    setLoggingOut(true)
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
    <div className="min-h-dvh bg-[#FAF8F4]">
      <div className="flex min-h-dvh">
        <GuruSidebar />

        {/* Mobile drawer */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              type="button"
              aria-label="Tutup menu"
              className="absolute inset-0 bg-[#1F2937]/30"
              onClick={() => setMobileOpen(false)}
            />
            <div className="absolute inset-y-0 left-0 flex w-[min(18rem,85vw)] max-w-[85vw] flex-col border-r border-[#E7E2D9] bg-[#FFFFFF] shadow-xl">
              <div className="flex items-center justify-between border-b border-[#E7E2D9] p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F766E] text-white">
                    <FlaskConical className="size-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-[15px] font-bold leading-tight text-[#1F2937]">SMP Islam Binakheir</p>
                    <p className="mt-0.5 text-xs text-[#6B7280]">EduGuru • IPA</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-[#E7E2D9] text-[#6B7280]"
                  aria-label="Tutup"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                <p className="mb-3 px-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Menu Utama
                </p>
                <nav className="space-y-1.5">
                  {navItems
                    .filter((item) => !item.hidden)
                    .map((item) => {
                      const Icon = item.icon
                      const active =
                        pathname === item.href ||
                        (item.href !== "/guru/dashboard" && pathname.startsWith(item.href))
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                            active
                              ? "border border-[#CCFBF1] bg-[#F0FDFA] font-semibold text-[#0F766E]"
                              : "border border-transparent text-[#6B7280] hover:bg-[#FAF8F4]"
                          )}
                        >
                          <Icon className="size-[18px]" />
                          <span>{item.label}</span>
                        </Link>
                      )
                    })}
                </nav>
              </div>

              <div className="space-y-3 border-t border-[#E7E2D9] p-4">
                <div className="flex items-center justify-between rounded-xl border border-[#E7E2D9] bg-[#FFFFFF] px-3 py-2">
                  <span className="text-xs text-[#6B7280]">Peran</span>
                  <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
                    {rolePill}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1F2937]">{profileName}</p>
                    <p className="truncate text-xs text-[#6B7280]">{profileSubtitle}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#FAF8F4] hover:text-[#1F2937] disabled:opacity-60"
                    aria-label="Keluar"
                  >
                    {loggingOut ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <GuruTopbar title={title} subtitle={subtitle} onMenuClick={() => setMobileOpen(true)} />
          <main className="flex-1 px-4 py-5 sm:px-6 lg:p-8">{children}</main>
        </div>
      </div>
    </div>
  )
}
