"use client"

import * as React from "react"
import {
  Bell,
  CalendarDays,
  ChevronDown,
  Menu,
  Search,
} from "lucide-react"

type TopbarProps = {
  title: string
  subtitle?: string
  onMenuClick?: () => void
}

export function GuruTopbar({ title, subtitle, onMenuClick }: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#E5DCD3] bg-[#FAF8F4]/90 backdrop-blur">
      <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DCD3] bg-white text-[#737A80] hover:text-[#202938] lg:hidden"
            aria-label="Buka menu"
          >
            <Menu className="size-5" />
          </button>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-tight text-[#202938] sm:text-xl">
              {title}
            </p>
            {subtitle ? (
              <p className="hidden truncate text-sm text-[#737A80] sm:block">{subtitle}</p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <label className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#737A80]" />
            <input
              type="search"
              placeholder="Cari kelas, siswa, materi..."
              className="h-10 w-52 rounded-xl border border-[#E5DCD3] bg-white pr-3 pl-9 text-sm text-[#202938] outline-none placeholder:text-[#737A80] focus:border-[#1B6463] focus:ring-3 focus:ring-[#1B6463]/10 xl:w-80"
            />
          </label>

          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-xl border border-[#E5DCD3] bg-white text-[#737A80] transition-colors hover:text-[#202938] md:hidden"
            aria-label="Cari"
          >
            <Search className="size-[18px]" />
          </button>

          <div className="hidden items-center gap-2 rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#737A80] lg:flex">
            <CalendarDays className="size-4 text-[#1B6463]" />
            <span className="whitespace-nowrap">21 Des 2026</span>
          </div>

          <button
            type="button"
            className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DCD3] bg-white text-[#737A80] transition-colors hover:text-[#202938]"
            aria-label="Notifikasi"
          >
            <Bell className="size-[18px]" />
            <span className="absolute top-2 right-2 size-2 rounded-full bg-[#D4820C] ring-2 ring-white" />
          </button>

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E5DCD3] bg-white p-1.5 sm:pr-2.5 text-left transition-colors hover:bg-[#FAF8F4]"
          >
            <div className="flex size-7 items-center justify-center rounded-lg bg-[#1B6463]/10 text-xs font-semibold text-[#1B6463]">
              PI
            </div>
            <span className="hidden text-sm font-medium text-[#202938] sm:block">Pak Ikbal</span>
            <ChevronDown className="hidden size-4 text-[#737A80] sm:block" />
          </button>
        </div>
      </div>
    </header>
  )
}
