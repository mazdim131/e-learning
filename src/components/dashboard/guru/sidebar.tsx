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
} from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { ROLE_LABELS, type UserRole } from "@/lib/rbac"
import { cn } from "@/lib/utils"
import Image from "next/image"

type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  hidden?: boolean
}

const ROLE_PREVIEW: { role: UserRole; href: string }[] = [
  { role: "guru", href: "/guru/dashboard" },
  { role: "murid", href: "/murid/dashboard" },
  { role: "peneliti", href: "/peneliti/dashboard" },
]

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function GuruSidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { role, setRole, user } = useRole()
  const [loggingOut, setLoggingOut] = React.useState(false)

  const navItems: NavItem[] = [
    { label: "Pemantauan", href: "/guru/dashboard", icon: LayoutDashboard },
    { label: "Modul & Materi", href: "/guru/modul", icon: BookOpen },
    { label: "Tugas & Assessment", href: "/guru/tugas", icon: ListChecks, hidden: true },
    { label: "Kelas & Sesi", href: "/guru/kelas", icon: SlidersHorizontal },
    { label: "Tes Ennis", href: "/guru/tes-ennis", icon: ClipboardCheck },
    {
      label: "Ekspor & Pengaturan",
      href: "/guru/riset",
      icon: Database,
      hidden: role === "guru",
    },
  ]

  const rolePill =
    role === "peneliti" ? "PENELITI" : role === "guru" ? "GURU" : "MURID"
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
    <aside className="hidden h-screen w-64 shrink-0 flex-col border-r border-[#E7E2D9] bg-[#FFFFFF] lg:sticky lg:top-0 lg:flex">
      <div className="border-b border-[#E7E2D9] p-5">
        <Link href="/guru/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[white] border text-white">
            {/* <FlaskConical className="size-5" aria-hidden="true" /> */}
            <Image
              src="/logo.png"
              alt="Logo SMP Islam Binakheir"
              width={40}
              height={40}
              priority
              className="h-10 w-10 rounded-xl object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-[#1F2937]">
              E-modul IPA
            </p>
            <p className="mt-0.5 truncate text-xs text-[#6B7280]">Lab Pembelajaran IPA</p>
          </div>
        </Link>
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
                      : "border border-transparent text-[#6B7280] hover:bg-[#FAF8F4] hover:text-[#1F2937]"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0",
                      active ? "text-[#0F766E]" : "text-[#6B7280]"
                    )}
                  />
                  <span className="min-w-0 truncate">{item.label}</span>
                </Link>
              )
            })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[#E7E2D9] p-4">
        {/* <div className="flex items-center justify-between rounded-xl border border-[#E7E2D9] bg-[#FFFFFF] px-3 py-2">
          <span className="text-xs text-[#6B7280]">Peran</span>
          <span className="rounded-full bg-[#F0FDFA] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#0F766E]">
            {rolePill}
          </span>
        </div> */}

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F766E] text-xs font-bold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            {/* <p className="truncate text-sm font-semibold text-[#1F2937]">{profileName}</p> */}
            <p className="truncate text-sm font-semibold text-[#1F2937]">Guru</p>
            <p className="truncate text-xs text-[#6B7280]">{profileSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#FAF8F4] hover:text-[#1F2937] disabled:opacity-60"
            aria-label="Keluar"
            title="Keluar"
          >
            {loggingOut ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}
          </button>
        </div>

        {/* Dev-only role preview to preserve existing RBAC testing flow */}
        {/* <details className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2">
          <summary className="cursor-pointer list-none text-[11px] font-medium text-[#6B7280]">
            Preview peran (dev)
          </summary>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {ROLE_PREVIEW.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => setRole(item.role)}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors",
                  role === item.role
                    ? "bg-[#0F766E] text-white"
                    : "bg-white text-[#6B7280] ring-1 ring-[#E7E2D9] hover:text-[#1F2937]"
                )}
              >
                {ROLE_LABELS[item.role].replace("Guru IPA", "Guru")}
              </button>
            ))}
          </div>
        </details> */}
      </div>
    </aside>
  )
}
