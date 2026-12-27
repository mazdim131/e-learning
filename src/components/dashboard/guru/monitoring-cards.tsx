"use client";

import * as React from "react";

type SessionProgress = { key: string; label: string; percent: number; done: number; total: number };
type MonitoringRow = {
  studentId: string; name: string; loginId: string; kelas: string; kelompok: string; sesi: string;
  lkpdId?: string | null; screen?: number | null;
  status: "belum_masuk" | "aktif" | "idle" | "tidak_ada_respon" | "keluar_halaman" | "keluar_fullscreen" | "praktikum";
  keluarHalaman: number; durasiOffPageDetik: number; lastSeenAt: string | null;
  updatedAt?: string | null;
};
type MonitoringData = { sessions: SessionProgress[]; ketuntasan: { percent: number; done: number; total: number }; rows: MonitoringRow[]; totalStudents: number; generatedAt: string };

const STATUS_META: Record<MonitoringRow["status"], { label: string; dot: string; pill: string }> = {
  belum_masuk: { label: "Belum masuk", dot: "bg-[#9CA3AF]", pill: "bg-[#F3F4F6] text-[#6B7280]" },
  aktif: { label: "Aktif", dot: "bg-[#16A34A]", pill: "bg-[#ECFDF5] text-[#166534]" },
  idle: { label: "Diam / Idle", dot: "bg-[#F59E0B]", pill: "bg-[#FFFBEB] text-[#B45309]" },
  tidak_ada_respon: { label: "Tidak Ada Respon", dot: "bg-[#EF4444]", pill: "bg-[#FEF2F2] text-[#B91C1C]" },
  keluar_halaman: { label: "Keluar Halaman", dot: "bg-[#DC2626]", pill: "bg-[#FEF2F2] text-[#B91C1C]" },
  keluar_fullscreen: { label: "Keluar Layar Penuh", dot: "bg-[#DC2626]", pill: "bg-[#FEF2F2] text-[#B91C1C]" },
  praktikum: { label: "Praktikum", dot: "bg-[#3B82F6]", pill: "bg-[#EFF6FF] text-[#1D4ED8]" },
};

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}

function timeAgo(iso: string | null) {
  if (!iso) return "-";
  const d = new Date(iso);
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function SemiGauge({ percent }: { percent: number }) {
  const p = Math.max(0, Math.min(100, percent));
  const r = 70;
  const c = Math.PI * r;
  const dash = (p / 100) * c;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 180 100" className="w-full max-w-[260px]">
        <path d="M20 90 A70 70 0 0 1 160 90" fill="none" stroke="#E5E7EB" strokeWidth="14" strokeLinecap="round" />
        <path d="M20 90 A70 70 0 0 1 160 90" fill="none" stroke="#14573A" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${dash} ${c}`} />
      </svg>
      <div className="-mt-10 text-center">
        <p className="text-4xl font-semibold tracking-tight text-[#202938]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{p}%</p>
        <p className="mt-1 text-xs text-[#737A80]">LKPD 1-4 Selesai</p>
      </div>
    </div>
  );
}

export function MonitoringCards() {
  const [data, setData] = React.useState<MonitoringData | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/guru/monitoring", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal memuat");
      setData(json.data as MonitoringData);
      setLastUpdated(new Date().toISOString());
      setError(null);
    } catch (e: any) {
      setError(e?.message || "Gagal memuat data monitoring");
    }
  }, []);

  React.useEffect(() => {
    void load();
    const t = window.setInterval(() => { void load(); }, 10000);
    return () => window.clearInterval(t);
  }, [load]);

  const sessions = data?.sessions ?? [
    { key: "lkpd-1", label: "L1", percent: 0, done: 0, total: 0 },
    { key: "lkpd-2", label: "L2", percent: 0, done: 0, total: 0 },
    { key: "lkpd-3", label: "L3", percent: 0, done: 0, total: 0 },
    { key: "lkpd-4", label: "L4", percent: 0, done: 0, total: 0 },
    { key: "pretest", label: "PRE", percent: 0, done: 0, total: 0 },
    { key: "posttest", label: "POST", percent: 0, done: 0, total: 0 },
  ];
  const ket = data?.ketuntasan ?? { percent: 0, done: 0, total: 0 };
  const rows = data?.rows ?? [];
  const [page, setPage] = React.useState(1);
  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="grid gap-4 sm:gap-6 xl:grid-cols-2">
        {/* Progres Penyelesaian Sesi */}
        <section className="rounded-[20px] border border-[#E7E2D9] bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#202938]">Progres Penyelesaian Sesi</h2>
              <p className="mt-1 text-sm text-[#737A80]">Persentase murid selesai tiap pertemuan</p>
            </div>
            <span className="rounded-full bg-[#F4F5F4] px-3 py-1 text-xs font-semibold text-[#14573A]">6 Sesi</span>
          </div>

          <div className="mt-6 grid grid-cols-6 gap-3 items-end">
            {sessions.map((s) => (
              <div key={s.key} className="flex flex-col items-center gap-2">
                <span className="text-[11px] font-semibold text-[#14573A]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{s.percent}%</span>
                <div className="relative h-40 w-full max-w-[44px] rounded-full bg-[#F4F5F4] overflow-hidden border border-[#ECEAE5]">
                  <div className="absolute bottom-0 left-0 right-0 rounded-full bg-[#14573A]" style={{ height: `${Math.max(0, Math.min(100, s.percent))}%` }} />
                </div>
                <span className="text-xs font-medium text-[#6B7280]">{s.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-[#8A9490]">Dihitung dari murid yang selesai / total murid terdaftar (tanpa DEMO-MURID).</p>
        </section>

        {/* Ketuntasan Modul Kelas */}
        <section className="rounded-[20px] border border-[#E7E2D9] bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-semibold text-[#202938]">Ketuntasan Modul Kelas</h2>
            <p className="mt-1 text-sm text-[#737A80]">Murid yang menyelesaikan seluruh LKPD 1-4</p>
          </div>
          <div className="mt-4 flex flex-col items-center justify-center">
            <SemiGauge percent={ket.percent} />
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-[#6B7280]">
              <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#14573A]" />Selesai ({ket.done})</span>
              <span className="inline-flex items-center gap-2"><span className="size-2.5 rounded-full bg-[#E5E7EB]" />Belum Tuntas ({Math.max(0, ket.total - ket.done)})</span>
            </div>
            <p className="mt-3 text-[11px] text-[#8A9490]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>Total murid: {ket.total}</p>
          </div>
        </section>
      </div>

      {/* Pemantauan Aktivitas Murid */}
      <section className="rounded-[20px] border border-[#E7E2D9] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#202938]">Pemantauan Aktivitas Murid</h2>
            <p className="mt-1 text-sm text-[#737A80]">Data fokus bersifat reflektif—bukan dasar penilaian sikap atau hukuman.</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-[#8A9490]">Terakhir diperbarui: <span style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{lastUpdated ? timeAgo(lastUpdated) : "-"}</span></p>
            {error ? <p className="mt-1 text-[11px] text-amber-700">Sambungan bermasalah, menampilkan data terakhir.</p> : <p className="mt-1 text-[11px] text-[#14573A]">Pembaruan otomatis tiap 10 detik</p>}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#6B7280]">
          {(["belum_masuk","aktif","idle","tidak_ada_respon","keluar_halaman","keluar_fullscreen","praktikum"] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-2"><span className={`size-2.5 rounded-full ${STATUS_META[k].dot}`} />{STATUS_META[k].label}</span>
          ))}
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b border-[#E7E2D9] text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                <th className="px-3 py-3">Murid</th>
                <th className="px-3 py-3">Kelompok</th>
                <th className="px-3 py-3">Sesi / Layar</th>
                <th className="px-3 py-3">Status Fokus</th>
                <th className="px-3 py-3">Keluar Halaman (x)</th>
                <th className="px-3 py-3">Durasi Off-Page (detik)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE2]">
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-8 text-center text-sm text-[#8A9490]">Belum ada data murid.</td></tr>
              ) : pagedRows.map((r) => {
                const meta = STATUS_META[r.status];
                return (
                  <tr key={r.studentId} className="hover:bg-[#FAFAF8]">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#14573A]/10 text-[11px] font-bold text-[#14573A]">{initials(r.name)}</div>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#202938]">{r.name}</p>
                          <p className="truncate text-[11px] text-[#8A9490]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{r.loginId} • {r.kelas}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[#4B5563]">{r.kelompok}</td>
                    <td className="px-3 py-3 text-[#4B5563]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{r.sesi}</td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.pill}`}>
                        <span className={`size-1.5 rounded-full ${meta.dot}`} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-[#202938]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{r.keluarHalaman}</td>
                    <td className="px-3 py-3 text-[#202938]" style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>{r.durasiOffPageDetik}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {rows.length > 0 ? (
          <div className="mt-4 flex flex-col gap-3 border-t border-[#E7E2D9] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#6B7280]">
              Menampilkan {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, rows.length)} dari {rows.length} murid
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                className="rounded-lg border border-[#E7E2D9] px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#FAF8F4] disabled:opacity-40"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-[#6B7280]">Halaman {safePage} / {totalPages}</span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                className="rounded-lg border border-[#E7E2D9] px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#FAF8F4] disabled:opacity-40"
              >
                Berikutnya
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
