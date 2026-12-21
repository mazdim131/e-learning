"use client";

import * as React from "react";
import { AlertTriangle, ChevronLeft, ChevronRight } from "lucide-react";

export type ViolationRow = {
  id: string;
  student_name: string;
  module_title: string;
  event_type: string;
  detail: string | null;
  occurred_at: string;
  class_name: string;
};

const LABELS: Record<string, string> = {
  tab_hidden: "Buka tab lain / tinggalkan halaman",
  window_blur: "Keluar dari halaman (blur)",
  fullscreen_exit: "Keluar fullscreen",
  page_leave: "Keluar/menutup halaman",
  copy: "Menyalin (copy/Ctrl+C)",
  paste: "Menempel (paste/Ctrl+V)",
  cut: "Memotong (cut/Ctrl+X)",
};

const PAGE_SIZE = 10;

export function ViolationMonitorClient({ rows }: { rows: ViolationRow[] }) {
  const classes = React.useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) set.add(r.class_name || "Tanpa Kelas");
    return Array.from(set);
  }, [rows]);

  const [selectedClass, setSelectedClass] = React.useState<string>(classes[0] ?? "Semua");
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    // keep selection valid
    if (!selectedClass || (selectedClass !== "Semua" && !classes.includes(selectedClass))) {
      setSelectedClass(classes[0] ?? "Semua");
    }
  }, [classes, selectedClass]);

  React.useEffect(() => { setPage(1); }, [selectedClass]);

  const filtered = React.useMemo(() => {
    if (selectedClass === "Semua") return rows;
    return rows.filter((r) => (r.class_name || "Tanpa Kelas") === selectedClass);
  }, [rows, selectedClass]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);

  const countsByClass = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) {
      const k = r.class_name || "Tanpa Kelas";
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [rows]);

  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedClass("Semua")}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold border ${selectedClass === "Semua" ? "bg-[#1B6463] text-white border-[#1B6463]" : "bg-white text-[#6B7280] border-[#E7E2D9] hover:bg-[#FAF8F4]"}`}
          >
            Semua ({rows.length})
          </button>
          {classes.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedClass(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold border ${selectedClass === c ? "bg-[#1B6463] text-white border-[#1B6463]" : "bg-white text-[#6B7280] border-[#E7E2D9] hover:bg-[#FAF8F4]"}`}
            >
              {c} ({countsByClass.get(c) ?? 0})
            </button>
          ))}
        </div>
        <p className="text-xs text-[#737A80]">
          Menampilkan {filtered.length === 0 ? 0 : start + 1}-{Math.min(start + PAGE_SIZE, filtered.length)} dari {filtered.length}
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#EFE8DD]">
        <table className="min-w-full text-sm">
          <thead className="bg-[#FAF8F4]">
            <tr className="border-b border-[#EFE8DD] text-left text-[11px] font-semibold uppercase tracking-wider text-[#737A80]">
              <th className="px-3 py-2.5">Waktu</th>
              <th className="px-3 py-2.5">Kelas</th>
              <th className="px-3 py-2.5">Murid</th>
              <th className="px-3 py-2.5">Assessment/Modul</th>
              <th className="px-3 py-2.5">Pelanggaran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFE8DD] bg-white">
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#737A80]">Tidak ada data pelanggaran untuk filter ini.</td>
              </tr>
            ) : pageRows.map((v) => (
              <tr key={v.id} className="align-top">
                <td className="px-3 py-3 whitespace-nowrap text-xs text-[#737A80]">
                  {new Date(v.occurred_at).toLocaleString("id-ID")}
                </td>
                <td className="px-3 py-3 text-xs text-[#6B7280]">{v.class_name || "Tanpa Kelas"}</td>
                <td className="px-3 py-3 font-medium text-[#202938]">{v.student_name}</td>
                <td className="px-3 py-3 text-[#737A80]">{v.module_title}</td>
                <td className="px-3 py-3">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DC1E4C]">
                    <AlertTriangle className="size-3.5" />
                    {LABELS[v.event_type] ?? v.detail ?? v.event_type}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-[#8A9490]">10 data per halaman</p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={safePage <= 1}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2D9] bg-white px-2.5 py-1.5 text-xs text-[#374151] disabled:opacity-50 hover:bg-[#FAF8F4]"
          >
            <ChevronLeft className="size-3.5" /> Prev
          </button>
          <span className="text-xs text-[#6B7280]">Halaman {safePage} / {totalPages}</span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={safePage >= totalPages}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2D9] bg-white px-2.5 py-1.5 text-xs text-[#374151] disabled:opacity-50 hover:bg-[#FAF8F4]"
          >
            Next <ChevronRight className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
