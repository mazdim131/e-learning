"use client";

import * as React from "react";
import { Download, FileSpreadsheet, FileText, Printer } from "lucide-react";

type MonitoringRow = {
  studentId: string; name: string; loginId: string; kelas: string; kelompok: string; sesi: string;
  lkpdId?: string | null; screen?: number | null;
  status: "belum_masuk" | "aktif" | "idle" | "tidak_ada_respon" | "keluar_halaman" | "keluar_fullscreen" | "praktikum";
  keluarHalaman: number; durasiOffPageDetik: number; lastSeenAt: string | null; updatedAt?: string | null;
};

const STATUS_LABEL: Record<MonitoringRow["status"], string> = {
  belum_masuk: "Belum masuk",
  aktif: "Aktif",
  idle: "Diam / Idle",
  tidak_ada_respon: "Tidak Ada Respon",
  keluar_halaman: "Keluar Halaman",
  keluar_fullscreen: "Keluar Layar Penuh",
  praktikum: "Praktikum",
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}
function esc(v: unknown) {
  return String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function buildRows(rows: MonitoringRow[]) {
  return rows.map((r) => {
    const pertemuan = r.lkpdId ? r.lkpdId.toUpperCase().replace("LKPD-", "LKPD ") : (r.sesi?.split(" / ")[0] || "-");
    const layar = typeof r.screen === "number" ? r.screen : (r.sesi?.match(/Layar\s+(\d+)/)?.[1] ?? "-");
    return {
      idmurid: r.loginId || r.studentId,
      nama: r.name,
      kelas: r.kelas,
      kelompok: r.kelompok,
      pertemuan,
      layar,
      status_aktif: STATUS_LABEL[r.status] ?? r.status,
      siswa_waktu_detik: "",
      checkpoint_salah: "",
      keterangan: STATUS_LABEL[r.status] ?? "",
      update_at: r.updatedAt || r.lastSeenAt || "",
      offpage_time: r.durasiOffPageDetik ?? 0,
    };
  });
}
const HEADERS = ["ID Murid","Nama","Kelas","Kelompok","Pertemuan","Layar","Status Aktif","Siswa Waktu (detik)","Checkpoint Salah","Keterangan","Update At","Offpage Time (detik)"];
const KEYS = ["idmurid","nama","kelas","kelompok","pertemuan","layar","status_aktif","siswa_waktu_detik","checkpoint_salah","keterangan","update_at","offpage_time"] as const;

function toExcel(rows: MonitoringRow[]) {
  const data = buildRows(rows);
  let html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"/></head><body><table border="1"><thead><tr>';
  for (const h of HEADERS) html += `<th style="background:#14573A;color:#fff;font-weight:700;padding:6px">${esc(h)}</th>`;
  html += "</tr></thead><tbody>";
  for (const row of data) { html += "<tr>"; for (const k of KEYS) html += `<td style="padding:5px">${esc((row as any)[k])}</td>`; html += "</tr>"; }
  html += "</tbody></table></body></html>";
  downloadBlob(new Blob([html], { type: "application/vnd.ms-excel" }), "progres-murid.xls");
}
function toDoc(rows: MonitoringRow[]) {
  const data = buildRows(rows);
  let html = '<html><head><meta charset="utf-8"/></head><body><h2>Data Progres Murid</h2><table border="1" cellpadding="5" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:12px"><thead><tr>';
  for (const h of HEADERS) html += `<th style="background:#14573A;color:#fff">${esc(h)}</th>`;
  html += "</tr></thead><tbody>";
  for (const row of data) { html += "<tr>"; for (const k of KEYS) html += `<td>${esc((row as any)[k])}</td>`; html += "</tr>"; }
  html += "</tbody></table></body></html>";
  downloadBlob(new Blob([html], { type: "application/msword" }), "progres-murid.doc");
}
function toPdf(rows: MonitoringRow[]) {
  const data = buildRows(rows);
  const win = window.open("", "_blank");
  if (!win) return;
  let html = '<html><head><meta charset="utf-8"/><title>Data Progres Murid</title><style>body{font-family:Arial,sans-serif;padding:16px}table{border-collapse:collapse;width:100%;font-size:11px}th,td{border:1px solid #ccc;padding:5px;text-align:left}th{background:#14573A;color:#fff}h2{margin:0 0 12px}</style></head><body><h2>Data Progres Murid</h2><table><thead><tr>';
  for (const h of HEADERS) html += `<th>${esc(h)}</th>`;
  html += "</tr></thead><tbody>";
  for (const row of data) { html += "<tr>"; for (const k of KEYS) html += `<td>${esc((row as any)[k])}</td>`; html += "</tr>"; }
  html += "</tbody></table><script>window.onload=()=>window.print()<\\/script></body></html>";
  win.document.write(html); win.document.close();
}

export function ExportProgressButtons() {
  const [loading, setLoading] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  async function run(kind: "excel" | "pdf" | "doc") {
    setLoading(kind); setErr(null);
    try {
      const res = await fetch("/api/guru/monitoring", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal memuat data");
      const rows = (json.data?.rows ?? []) as MonitoringRow[];
      if (kind === "excel") toExcel(rows);
      else if (kind === "pdf") toPdf(rows);
      else toDoc(rows);
    } catch (e: any) {
      setErr(e?.message || "Gagal export");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">Export Data Progres Murid</h2>
          <p className="mt-1 text-xs text-[#6B7280]">Unduh data progres (Pretest/Posttest/LKPD) berisi ID murid, nama, kelas, kelompok, pertemuan, layar, status, waktu, checkpoint salah, keterangan, update, off-page.</p>
          {err ? <p className="mt-1 text-xs text-red-600">{err}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!!loading} onClick={() => run("excel")} className="inline-flex items-center gap-2 rounded-xl border border-[#D7E7D0] bg-white px-3 py-2 text-sm font-medium text-[#1F7A3A] hover:bg-[#F3FAF1] disabled:opacity-60">
            <FileSpreadsheet className="size-4" /> {loading === "excel" ? "Memuat..." : "Excel"}
          </button>
          <button type="button" disabled={!!loading} onClick={() => run("pdf")} className="inline-flex items-center gap-2 rounded-xl border border-[#F2D7D7] bg-white px-3 py-2 text-sm font-medium text-[#B42318] hover:bg-[#FFF5F5] disabled:opacity-60">
            <Printer className="size-4" /> {loading === "pdf" ? "Memuat..." : "PDF"}
          </button>
          <button type="button" disabled={!!loading} onClick={() => run("doc")} className="inline-flex items-center gap-2 rounded-xl border border-[#D7E3F8] bg-white px-3 py-2 text-sm font-medium text-[#2457B2] hover:bg-[#F4F8FF] disabled:opacity-60">
            <FileText className="size-4" /> {loading === "doc" ? "Memuat..." : "Word"}
          </button>
        </div>
      </div>
    </div>
  );
}
