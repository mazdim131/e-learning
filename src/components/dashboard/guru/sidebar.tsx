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
  Settings2,
  Share2,
  Users,
} from "lucide-react"

import { useRole } from "@/components/auth/role-context"
import { ROLE_LABELS, type UserRole } from "@/lib/rbac"
import { cn } from "@/lib/utils"

type NavItem = {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

const GURU_NAV: NavItem[] = [
  { label: "Dashboard", href: "/guru/dashboard", icon: LayoutDashboard },
  { label: "Kelas & Sesi", href: "/guru/kelas-sesi", icon: Users, badge: "6" },
  { label: "Modul & Materi", href: "/guru/modul", icon: BookOpen },
  { label: "Tugas & Praktikum", href: "/guru/tugas", icon: FlaskConical, badge: "8" },
  { label: "Analitik Siswa", href: "/guru/analitik", icon: GraduationCap },
  { label: "Berbagi Data Riset", href: "/guru/riset", icon: Share2 },
]

const ROLE_PREVIEW: { role: UserRole; href: string }[] = [
  { role: "guru", href: "/guru/dashboard" },
  { role: "murid", href: "/murid/dashboard" },
  { role: "peneliti", href: "/peneliti/dashboard" },
]

export function GuruSidebar() {
  const pathname = usePathname()
  const { role, setRole } = useRole()

  return (
    <aside className="hidden w-[280px] shrink-0 border-r border-[#E5DCD3] bg-white lg:flex lg:flex-col">
      <div className="px-6 pt-6 pb-5">
        <Link href="/guru/dashboard" className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#1B6463] text-white shadow-sm">
            <span className="text-sm font-bold tracking-tight">EG</span>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold tracking-tight text-[#202938]">
              EduGuru
            </p>
            <p className="truncate text-xs text-[#737A80]">Platform Belajar IPA</p>
          </div>
        </Link>
      </div>

      <div className="px-4">
        <p className="px-3 pb-2 text-[11px] font-semibold tracking-[0.08em] text-[#737A80] uppercase">
          Menu Guru
        </p>
        <nav className="space-y-1">
          {GURU_NAV.map((item) => {
            const Icon = item.icon
            const active =
              pathname === item.href ||
              (item.href !== "/guru/dashboard" && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#F0FDFA] text-[#1B6463]"
                    : "text-[#737A80] hover:bg-[#FAF8F4] hover:text-[#202938]"
                )}
              >
                <Icon
                  className={cn(
                    "size-[18px] shrink-0",
                    active ? "text-[#1B6463]" : "text-[#737A80] group-hover:text-[#202938]"
                  )}
                />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      "inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      active
                        ? "bg-[#1B6463]/10 text-[#1B6463]"
                        : "bg-[#F7F2E9] text-[#737A80]"
                    )}
                  >
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="mt-auto space-y-4 px-4 pb-5">
        <div className="rounded-2xl border border-[#E5DCD3] bg-[#FAF8F4] p-4">
          <div className="flex items-center gap-2 text-[#202938]">
            <Settings2 className="size-4 text-[#1B6463]" />
            <p className="text-xs font-semibold">Preview Peran (dev)</p>
          </div>
          <p className="mt-1.5 text-[11px] leading-5 text-[#737A80]">
            Simulasikan akses RBAC antar peran.
          </p>
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            {ROLE_PREVIEW.map((item) => (
              <button
                key={item.role}
                type="button"
                onClick={() => setRole(item.role)}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-[10px] font-semibold transition-colors",
                  role === item.role
                    ? "bg-[#1B6463] text-white"
                    : "bg-white text-[#737A80] ring-1 ring-[#E5DCD3] hover:text-[#202938]"
                )}
              >
                {ROLE_LABELS[item.role].replace("Guru IPA", "Guru")}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[10px] leading-4 text-[#737A80]">
            Mengganti peran akan mengarahkan ke dashboard sesuai hak akses.
          </p>
        </div>

        <div className="border-t border-[#E5DCD3] pt-4">
          <div className="flex items-center gap-3 px-2">
            <div className="flex size-9 items-center justify-center rounded-full bg-[#1B6463]/10 text-sm font-semibold text-[#1B6463]">
              PI
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#202938]">Pak Ikbal</p>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-semibold text-[#1B6463] ring-1 ring-[#1B6463]/15">
                  {ROLE_LABELS.guru}
                </span>
              </div>
            </div>
            <Link
              href="/login"
              className="inline-flex size-8 items-center justify-center rounded-lg text-[#737A80] transition-colors hover:bg-[#FAF8F4] hover:text-[#DC1E4C]"
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut className="size-4" />
            </Link>
          </div>
        </div>
      </div>
    </aside>
  )
}
