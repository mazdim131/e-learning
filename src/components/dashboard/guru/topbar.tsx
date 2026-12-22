"use client"

import * as React from "react"
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Menu,
  Search,
} from "lucide-react"

import { useRole } from "@/components/auth/role-context"

type TopbarProps = {
  title: string
  subtitle?: string
  onMenuClick?: () => void
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[1][0]).toUpperCase()
}

export function GuruTopbar({ title, subtitle, onMenuClick }: TopbarProps) {
  const { user } = useRole()
  const name = user?.fullName ?? "Akun Guru"
  const initials = getInitials(name)

  return (
    <header className="sticky top-0 z-20 border-b border-[#E7E2D9] bg-[#FAF8F4]/95 backdrop-blur">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E7E2D9] bg-white text-[#6B7280] hover:text-[#1F2937] lg:hidden"
            aria-label="Buka menu"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 lg:hidden">
            <p className="truncate text-base font-semibold tracking-tight text-[#1F2937]">
              {title}
            </p>
            {subtitle ? (
              <p className="truncate text-xs text-[#6B7280]">{subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* <label className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              placeholder="Cari kelas, murid, materi..."
              className="h-10 w-52 rounded-xl border border-[#E7E2D9] bg-white pr-3 pl-9 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-3 focus:ring-[#0F766E]/10 xl:w-72"
            />
          </label>

          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-[#E7E2D9] bg-white text-[#6B7280] transition-colors hover:text-[#1F2937] md:hidden"
            aria-label="Cari"
          >
            <Search className="size-[18px]" />
          </button> */}

          {/* <div className="hidden items-center gap-2 rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-sm text-[#6B7280] lg:flex">
            <CalendarDays className="size-4 text-[#0F766E]" />
            <span className="whitespace-nowrap">Semester Genap</span>
          </div> */}

          <button
            type="button"
            className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E7E2D9] bg-white text-[#6B7280] transition-colors hover:text-[#1F2937]"
            aria-label="Notifikasi"
          >
            <Bell className="size-[18px]" />
            <span className="absolute top-2 right-2 size-2 rounded-full bg-[#D4820C] ring-2 ring-white" />
          </button>

          {/* <div className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2D9] bg-white p-1.5 text-left sm:pr-2.5">
            <div className="flex size-7 items-center justify-center rounded-lg bg-[#0F766E]/10 text-xs font-semibold text-[#0F766E]">
              {initials}
            </div>
            <span className="hidden text-sm font-medium text-[#1F2937] sm:block">{name}</span>
            <ChevronDown className="hidden size-4 text-[#6B7280] sm:block" />
          </div> */}
        </div>
      </div>
    </header>
  )
}
