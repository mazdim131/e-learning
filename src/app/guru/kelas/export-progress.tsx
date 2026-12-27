"use client";

import * as React from "react";
import { FileDown } from "lucide-react";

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



function lkpdLabel(lkpdId: string) {
  if (!lkpdId) return "-";
  if (lkpdId.startsWith("lkpd-")) return `LKPD ${lkpdId.replace("lkpd-", "")}`;
  return lkpdId.toUpperCase();
}

export function ExportProgressButtons() {
  const [loading, setLoading] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);

  async function exportPdf() {
    setLoading(true); setErr(null);
    try {
      const res = await fetch("/api/guru/monitoring", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Gagal memuat data");
      const rows = (json.data?.rows ?? []) as MonitoringRow[];

      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;

      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      doc.setFontSize(14);
      doc.text("Data Progres Murid", 14, 14);
      doc.setFontSize(9);
      doc.text(`Diekspor: ${new Date().toLocaleString("id-ID")}`, 14, 20);

      const head = [[
        "ID Murid", "Nama", "Kelompok", "Pertemuan", "Layar Terakhir",
        "Keluar Halaman", "Total Detik Keluar", "Checkpoint Salah", "Status", "Ringkasan Aktivitas", "Updated At"
      ]];

      const body = rows.map((r) => {
        const pertemuan = r.lkpdId ? lkpdLabel(r.lkpdId) : (r.sesi?.split(" / ")[0] || "-");
        const layar = typeof r.screen === "number" ? String(r.screen) : (r.sesi?.match(/Layar\s+(\d+)/)?.[1] ?? "-");
        const status = STATUS_LABEL[r.status] ?? r.status;
        const ringkasan = `${status}${r.sesi ? ` • ${r.sesi}` : ""}${r.durasiOffPageDetik ? ` • off-page ${r.durasiOffPageDetik} dtk` : ""}`;
        return [
          r.loginId || r.studentId,
          r.name,
          r.kelompok || "-",
          pertemuan,
          layar,
          String(r.keluarHalaman ?? 0),
          String(r.durasiOffPageDetik ?? 0),
          "", // checkpoint salah belum ditrack
          status,
          ringkasan,
          r.updatedAt || r.lastSeenAt || "-",
        ];
      });

      autoTable(doc, {
        head,
        body,
        startY: 24,
        styles: { fontSize: 7, cellPadding: 2, overflow: "linebreak" },
        headStyles: { fillColor: [20, 87, 58], textColor: 255, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [248, 250, 248] },
        margin: { left: 10, right: 10 },
      });

      doc.save("progres-murid.pdf");
    } catch (e: any) {
      setErr(e?.message || "Gagal export PDF");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#E7E2D9] bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-[#1F2937]">Export Data Progres Murid</h2>
          <p className="mt-1 text-xs text-[#6B7280]">Unduh PDF progres murid (ID murid, nama, kelompok, pertemuan, layar terakhir, keluar halaman, total detik keluar, checkpoint salah, status, ringkasan aktivitas, updated at).</p>
          {err ? <p className="mt-1 text-xs text-red-600">{err}</p> : null}
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={exportPdf}
          className="inline-flex items-center gap-2 rounded-xl border border-[#F2D7D7] bg-white px-4 py-2 text-sm font-medium text-[#B42318] hover:bg-[#FFF5F5] disabled:opacity-60"
        >
          <FileDown className="size-4" /> {loading ? "Menyiapkan PDF..." : "Download PDF"}
        </button>
      </div>
    </div>
  );
}
