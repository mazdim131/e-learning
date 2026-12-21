"use client"

import * as React from "react"
import { Database, Info, ShieldCheck } from "lucide-react"

import { cn } from "@/lib/utils"

export function ResearchShareCard() {
  const [enabled, setEnabled] = React.useState(true)

  return (
    <div className="rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#98CCD0]/20 text-[#1B6463]">
          <Database className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#202938]">
                Berbagi Data untuk Peneliti
              </h2>
              <p className="mt-1 text-sm leading-6 text-[#737A80]">
                Izinkan data pembelajaran kelas dibagikan sebagai dataset anonim
                (tanpa identitas siswa).
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="Aktifkan berbagi data anonim untuk peneliti"
              onClick={() => setEnabled((v) => !v)}
              className={cn(
                "relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center self-start rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B6463]/30",
                enabled ? "bg-[#1B6463]" : "bg-[#D4CCC2]"
              )}
            >
              <span
                className={cn(
                  "inline-block size-5 transform rounded-full bg-white shadow-sm transition-transform",
                  enabled ? "translate-x-5" : "translate-x-0.5"
                )}
              />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            <div className="flex items-start gap-2 text-xs text-[#737A80]">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#1F994D]" />
              <span>Nama, email, dan ID siswa dihapus otomatis sebelum dibagikan.</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-[#737A80]">
              <Info className="mt-0.5 size-3.5 shrink-0 text-[#316DE1]" />
              <span>Peneliti hanya melihat tren agregat &amp; data nilai anonim.</span>
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-[#FAF8F4] px-3 py-2.5">
            <p className="text-xs text-[#737A80]">
              Status:{" "}
              <span className={cn("font-semibold", enabled ? "text-[#1F994D]" : "text-[#D4820C]")}>
                {enabled ? "Aktif — data anonim tersedia" : "Nonaktif — data tidak dibagikan"}
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
