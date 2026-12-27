"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Menu,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react"

type TopbarProps = {
  title: string
  subtitle?: string
  onMenuClick?: () => void
}

type FeatureItem = {
  label: string
  description: string
  href: string
  keywords: string
  icon: React.ComponentType<{ className?: string }>
}

const FEATURES: FeatureItem[] = [
  { label: "Pemantauan", description: "Ringkasan progres, ketuntasan, aktivitas murid", href: "/guru/dashboard", keywords: "dashboard monitor progres aktivitas murid ketuntasan sesi", icon: LayoutDashboard },
  { label: "Edit LKPD", description: "Edit isi/pertanyaan LKPD 1-4", href: "/guru/modul", keywords: "lkpd soal pertanyaan edit konten modul materi", icon: BookOpen },
  { label: "Kartu Info", description: "Edit kartu info LKPD 1-4", href: "/guru/kartu-info", keywords: "kartu info video infografis sumber", icon: FileText },
  { label: "Kelas & Sesi", description: "Kelola kelas, murid, dan buka/tutup sesi LKPD", href: "/guru/kelas", keywords: "kelas sesi murid akun pin kelompok kontrol buka tutup", icon: SlidersHorizontal },
  { label: "Tes Ennis", description: "Kelola instrumen dan penilaian tes Ennis", href: "/guru/tes-ennis", keywords: "ennis tes pretest posttest penilaian skor", icon: ClipboardCheck },
]

export function GuruTopbar({ title, subtitle, onMenuClick }: TopbarProps) {
  const pathname = usePathname()
  const [open, setOpen] = React.useState(false)
  const [q, setQ] = React.useState("")
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const wrapRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => { setOpen(false); setQ(""); }, [pathname])

  React.useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [open])

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current) return;
      if (!wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open])

  const query = q.trim().toLowerCase()
  const results = query
    ? FEATURES.filter((f) => `${f.label} ${f.description} ${f.keywords}`.toLowerCase().includes(query))
    : FEATURES

  return (
    <header ref={wrapRef} className="sticky top-0 z-20 border-b border-[#E7E2D9] bg-[#FAF8F4]/95 backdrop-blur">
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



          {/* Desktop search */}
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={q}
              onChange={(e) => { setQ(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder="Cari fitur..."
              className="h-10 w-56 rounded-xl border border-[#E7E2D9] bg-white pr-3 pl-9 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-3 focus:ring-[#0F766E]/10 xl:w-72"
              aria-label="Cari fitur"
            />
            {open ? (
              <div className="absolute right-0 top-[calc(100%+8px)] z-30 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-[#E7E2D9] bg-white p-2 shadow-[0_18px_40px_-20px_rgba(31,41,55,0.25)]">
                <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">Fitur</p>
                {results.length === 0 ? (
                  <p className="px-3 py-3 text-sm text-[#6B7280]">Fitur tidak ditemukan.</p>
                ) : results.map((f) => {
                  const Icon = f.icon;
                  return (
                    <Link key={f.href} href={f.href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-[#FAF8F4]">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F766E]"><Icon className="size-4" /></div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#1F2937]">{f.label}</p>
                        <p className="truncate text-xs text-[#6B7280]">{f.description}</p>
                      </div>
                      <ArrowRight className="size-4 shrink-0 text-[#9CA3AF]" />
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Mobile search button */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#E7E2D9] bg-white text-[#6B7280] transition-colors hover:text-[#1F2937] md:hidden"
            aria-label="Cari fitur"
            aria-expanded={open}
          >
            {open ? <X className="size-[18px]" /> : <Search className="size-[18px]" />}
          </button>
        </div>
      </div>

      {/* Mobile search panel */}
      {open ? (
        <div className="border-t border-[#E7E2D9] bg-white px-4 py-3 md:hidden">
          <label className="relative block">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari fitur..."
              className="h-10 w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] pr-3 pl-9 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
              aria-label="Cari fitur"
            />
          </label>
          <div className="mt-2 space-y-1">
            {results.length === 0 ? (
              <p className="px-2 py-3 text-sm text-[#6B7280]">Fitur tidak ditemukan.</p>
            ) : results.map((f) => {
              const Icon = f.icon;
              return (
                <Link key={f.href} href={f.href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm hover:bg-[#FAF8F4]">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#F0FDFA] text-[#0F766E]"><Icon className="size-4" /></div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[#1F2937]">{f.label}</p>
                    <p className="truncate text-xs text-[#6B7280]">{f.description}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-[#9CA3AF]" />
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}
    </header>
  )
}
