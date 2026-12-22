"use client";

import * as React from "react";
import { useTransition } from "react";
import { CheckCircle2, LoaderCircle, Search, TriangleAlert, Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import { calcStudentSummary, type EnnisIndicatorDef, type IndicatorScore } from "@/lib/ennis";
import { saveIndicatorScoreAction } from "@/server/ennis-actions";

type Student = { id: string; name: string; loginId: string };
type ScoresMap = Record<string, Record<string, { pretest: number | null; posttest: number | null }>>;

export type SpeedGraderData = {
  indicators: EnnisIndicatorDef[];
  students: Student[];
  pretestAssessmentId: string | null;
  posttestAssessmentId: string | null;
  moduleTitle: string | null;
  scores: ScoresMap;
  answers: Record<string, { pretest: Record<string, string>; posttest: Record<string, string> }>;
};

type SaveState = "idle" | "saving" | "saved" | "error";

function pillClass(active: boolean) {
  return cn(
    "inline-flex h-7 min-w-7 items-center justify-center rounded-md border px-1 text-[11px] font-semibold transition-colors",
    active
      ? "border-[#0F766E] bg-[#0F766E] text-white shadow-sm"
      : "border-[#D8D2C9] bg-white text-[#5F6B66] hover:border-[#0F766E]/40 hover:bg-[#F3FAF8]"
  );
}

function categoryTone(cat: string) {
  if (cat === "Tinggi") return "text-[#1F994D] bg-[#EAF8EF] border-[#BFE3CF]";
  if (cat === "Sedang") return "text-[#B7791F] bg-[#FFF8E8] border-[#F3DE9A]";
  if (cat === "Rendah") return "text-[#DC1E4C] bg-[#FFF1F2] border-[#F7C7D1]";
  return "text-[#6B7280] bg-[#F7F5F1] border-[#E7E2D9]";
}



function escHtml(s: string) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function buildRows(data: SpeedGraderData, scoresMap: ScoresMap) {
  return data.students.map((s) => {
    const ans = data.answers[s.id] ?? { pretest: {}, posttest: {} };
    const scores = scoresMap[s.id] ?? {};
    const perQ = data.indicators.map((ind, i) => {
      const q = i + 1;
      const preAns = ans.pretest[`A${q}`] ?? "";
      const postAns = ans.posttest[`B${q}`] ?? "";
      const sc = scores[ind.id] ?? { pretest: null, posttest: null };
      return { q, codePre: `A${q}`, codePost: `B${q}`, preAns, postAns, preScore: sc.pretest ?? null, postScore: sc.posttest ?? null, indikator: ind.name, taxonomy: ind.taxonomy ?? "" };
    });
    const preTotal = perQ.reduce((a, b) => a + (b.preScore ?? 0), 0);
    const postTotal = perQ.reduce((a, b) => a + (b.postScore ?? 0), 0);
    const max = data.indicators.reduce((a, b) => a + b.maxScore, 0);
    const gain = max - preTotal === 0 ? null : (postTotal - preTotal) / (max - preTotal);
    return { student: s, perQ, preTotal, postTotal, max, gain };
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportExcel(data: SpeedGraderData, scoresMap: ScoresMap) {
  const rows = buildRows(data, scoresMap);
  const th = "style=\"background:#0F766E;color:#ffffff;font-weight:bold;padding:8px;border:1px solid #cbd5e1;text-align:center;vertical-align:middle;\"";
  const th2 = "style=\"background:#E8F5F3;color:#134E4A;font-weight:bold;padding:8px;border:1px solid #cbd5e1;text-align:center;vertical-align:middle;\"";
  const td = "style=\"padding:7px;border:1px solid #d1d5db;vertical-align:top;\"";
  const tdC = "style=\"padding:7px;border:1px solid #d1d5db;text-align:center;vertical-align:top;\"";
  const tdTotal = "style=\"padding:7px;border:1px solid #cbd5e1;background:#FFF8E8;font-weight:bold;text-align:center;\"";
  const tdTotalLabel = "style=\"padding:7px;border:1px solid #cbd5e1;background:#FFF8E8;font-weight:bold;\"";

  let html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
  <head><meta charset="utf-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Hasil Ennis</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]-->
  <style>body{font-family:Calibri,Arial,sans-serif;font-size:11pt} table{border-collapse:collapse}</style></head><body>`;
  html += `<table><tr><td colspan="11" style="font-size:16pt;font-weight:bold;color:#0F766E;padding:10px;">Hasil Tes Ennis (Pretest &amp; Posttest)</td></tr>`;
  html += `<tr><td colspan="11" style="padding:4px 10px;color:#555;">Jumlah murid: ${rows.length} &nbsp;|&nbsp; Skor maks per soal: 4</td></tr><tr><td colspan="11"></td></tr></table>`;

  html += "<table><thead>";
  html += `<tr>
    <th ${th} rowspan="2">No</th>
    <th ${th} rowspan="2">Nama Murid</th>
    <th ${th} rowspan="2">Login ID</th>
    <th ${th} rowspan="2">Soal</th>
    <th ${th} rowspan="2">Indikator</th>
    <th ${th2} colspan="2">Pretest (A)</th>
    <th ${th2} colspan="2">Posttest (B)</th>
    <th ${th} rowspan="2">Selisih</th>
  </tr>`;
  html += `<tr>
    <th ${th2}>Jawaban</th><th ${th2}>Skor (0-4)</th>
    <th ${th2}>Jawaban</th><th ${th2}>Skor (0-4)</th>
  </tr></thead><tbody>`;

  rows.forEach((r, idx) => {
    r.perQ.forEach((q, qi) => {
      const zebra = idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
      const diff = (q.postScore ?? 0) - (q.preScore ?? 0);
      html += `<tr style="background:${zebra};">
        <td ${tdC}>${qi === 0 ? idx + 1 : ""}</td>
        <td ${td}>${qi === 0 ? escHtml(r.student.name) : ""}</td>
        <td ${tdC}>${qi === 0 ? escHtml(r.student.loginId) : ""}</td>
        <td ${tdC}>${q.codePre} / ${q.codePost}</td>
        <td ${td}>${escHtml(q.indikator)}</td>
        <td ${td}>${escHtml(q.preAns || "-")}</td>
        <td ${tdC}>${q.preScore ?? ""}</td>
        <td ${td}>${escHtml(q.postAns || "-")}</td>
        <td ${tdC}>${q.postScore ?? ""}</td>
        <td ${tdC}>${(q.preScore == null && q.postScore == null) ? "" : diff}</td>
      </tr>`;
    });
    html += `<tr>
      <td ${tdTotalLabel} colspan="5">TOTAL — ${escHtml(r.student.name)} (Maks ${r.max})</td>
      <td ${tdTotal} colspan="2">Pretest: ${r.preTotal}</td>
      <td ${tdTotal} colspan="2">Posttest: ${r.postTotal}</td>
      <td ${tdTotal}>N-Gain: ${r.gain == null ? "-" : r.gain.toFixed(3)}</td>
    </tr>`;
  });
  html += "</tbody></table></body></html>";

  const blob = new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8;" });
  downloadBlob(blob, "hasil-tes-ennis.xls");
}

function exportDoc(data: SpeedGraderData, scoresMap: ScoresMap) {
  const rows = buildRows(data, scoresMap);
  let html = `<html><head><meta charset="utf-8"><title>Hasil Tes Ennis</title>
  <style>body{font-family:Arial,sans-serif;font-size:11pt;color:#111}h1{font-size:18pt;color:#0F766E}h2{font-size:13pt;margin-top:20px;color:#134E4A}table{border-collapse:collapse;width:100%;margin-top:8px}th,td{border:1px solid #999;padding:6px 8px;vertical-align:top}th{background:#E8F5F3;color:#134E4A} .total{background:#FFF8E8;font-weight:bold} .meta{color:#555;margin-bottom:12px}</style>
  </head><body><h1>Hasil Tes Ennis (Pretest &amp; Posttest)</h1><p class="meta">Jumlah murid: ${rows.length}</p>`;
  rows.forEach((r, idx) => {
    html += `<h2>${idx + 1}. ${escHtml(r.student.name)} (${escHtml(r.student.loginId)})</h2>`;
    html += `<p>Total Pretest: <b>${r.preTotal}</b>/${r.max} &nbsp;|&nbsp; Total Posttest: <b>${r.postTotal}</b>/${r.max} &nbsp;|&nbsp; N-Gain: <b>${r.gain == null ? "-" : r.gain.toFixed(3)}</b></p>`;
    html += "<table><thead><tr><th>No</th><th>Indikator</th><th>Jawaban Pretest (A)</th><th>Skor</th><th>Jawaban Posttest (B)</th><th>Skor</th></tr></thead><tbody>";
    r.perQ.forEach((q) => {
      html += `<tr><td style="text-align:center">${q.q}</td><td>${escHtml(q.indikator)}</td><td>${escHtml(q.preAns || "-")}</td><td style="text-align:center">${q.preScore ?? ""}</td><td>${escHtml(q.postAns || "-")}</td><td style="text-align:center">${q.postScore ?? ""}</td></tr>`;
    });
    html += `<tr class="total"><td colspan="3">TOTAL</td><td style="text-align:center">${r.preTotal}</td><td></td><td style="text-align:center">${r.postTotal}</td></tr>`;
    html += "</tbody></table>";
  });
  html += "</body></html>";
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  downloadBlob(blob, "hasil-tes-ennis.doc");
}

function exportPdf(data: SpeedGraderData, scoresMap: ScoresMap) {
  const rows = buildRows(data, scoresMap);
  let html = `<html><head><meta charset="utf-8"><title>Hasil Tes Ennis</title>
  <style>
    body{font-family:Arial,sans-serif;font-size:11px;color:#111;padding:16px}
    h1{font-size:20px;margin:0 0 4px 0;color:#0F766E;text-align:center}
    .meta{color:#555;margin:0 0 16px 0;text-align:center}
    h2{font-size:13px;margin-top:20px;color:#134E4A}
    table{border-collapse:collapse;width:100%;margin-top:8px}
    th,td{border:1px solid #999;padding:6px;vertical-align:top;font-size:10.5px}
    th{background:#E8F5F3;color:#134E4A}
    .total{background:#FFF8E8;font-weight:bold}
    @media print{
      .no-print{display:none !important}
      body{padding:0}
      @page{margin:12mm}
    }
  </style>
  </head><body>
  <div class="no-print" style="margin-bottom:12px;"><button onclick="window.print()" style="padding:8px 14px;background:#0F766E;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:600">Cetak / Simpan PDF</button></div>
  <h1>Hasil Tes Ennis (Pretest &amp; Posttest)</h1>
  <p class="meta">Jumlah murid: ${rows.length}</p>`;
  rows.forEach((r, idx) => {
    html += `<h2>${idx + 1}. ${escHtml(r.student.name)} (${escHtml(r.student.loginId)})</h2>`;
    html += `<p>Total Pretest: <b>${r.preTotal}</b>/${r.max} &nbsp;|&nbsp; Total Posttest: <b>${r.postTotal}</b>/${r.max} &nbsp;|&nbsp; N-Gain: <b>${r.gain == null ? "-" : r.gain.toFixed(3)}</b></p>`;
    html += "<table><thead><tr><th style=\"width:28px\">No</th><th>Indikator</th><th>Jawaban Pretest (A)</th><th style=\"width:40px\">Skor</th><th>Jawaban Posttest (B)</th><th style=\"width:40px\">Skor</th></tr></thead><tbody>";
    r.perQ.forEach((q) => {
      html += `<tr><td style="text-align:center">${q.q}</td><td>${escHtml(q.indikator)}</td><td>${escHtml(q.preAns || "-")}</td><td style="text-align:center">${q.preScore ?? ""}</td><td>${escHtml(q.postAns || "-")}</td><td style="text-align:center">${q.postScore ?? ""}</td></tr>`;
    });
    html += `<tr class="total"><td colspan="3">TOTAL</td><td style="text-align:center">${r.preTotal}</td><td></td><td style="text-align:center">${r.postTotal}</td></tr>`;
    html += "</tbody></table>";
  });
  html += "</body></html>";
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, "_blank");
  if (!w) { alert("Popup diblokir. Izinkan popup untuk ekspor PDF."); URL.revokeObjectURL(url); return; }
  w.addEventListener("load", () => { setTimeout(() => { w.print(); }, 300); });
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
export default function SpeedGraderClient({
  initialData,
  loadError,
}: {
  initialData: SpeedGraderData;
  loadError: string | null;
}) {
  const [query, setQuery] = React.useState("");
  const [selectedId, setSelectedId] = React.useState(initialData.students[0]?.id ?? "");
  const [scores, setScores] = React.useState<ScoresMap>(initialData.scores);
  const [saveState, setSaveState] = React.useState<SaveState>("idle");
  const [saveMsg, setSaveMsg] = React.useState<string>("");
  const [, startTransition] = useTransition();
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingRef = React.useRef(0);

  const students = initialData.students;
  const indicators = initialData.indicators;

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.name.toLowerCase().includes(q) || s.loginId.toLowerCase().includes(q));
  }, [students, query]);

  const selected = students.find((s) => s.id === selectedId) ?? students[0] ?? null;

  function getScore(studentId: string, indicatorId: string): { pretest: number | null; posttest: number | null } {
    return scores[studentId]?.[indicatorId] ?? { pretest: null, posttest: null };
  }

  function countGraded(studentId: string) {
    let done = 0;
    for (const ind of indicators) {
      const s = getScore(studentId, ind.id);
      if (s.pretest !== null && s.posttest !== null) done++;
    }
    return done;
  }

  const selectedSummary = React.useMemo(() => {
    if (!selected) return null;
    const arr: IndicatorScore[] = indicators.map((ind) => {
      const s = getScore(selected.id, ind.id);
      return { indicatorId: ind.id, pretest: s.pretest, posttest: s.posttest };
    });
    return calcStudentSummary(indicators, arr);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id, scores, indicators]);

  function scheduleSave(payload: { assessmentId: string; studentId: string; indicatorId: string; score: number }) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveState("saving");
    setSaveMsg("Menyimpan...");
    pendingRef.current += 1;
    const ticket = pendingRef.current;
    saveTimer.current = setTimeout(() => {
      startTransition(async () => {
        const res = await saveIndicatorScoreAction(payload);
        if (ticket !== pendingRef.current) return; // stale
        if (!res.ok) {
          setSaveState("error");
          setSaveMsg(res.error || "Gagal simpan — coba lagi");
          return;
        }
        setSaveState("saved");
        setSaveMsg("Tersimpan");
      });
    }, 350);
  }

  function setIndicatorScore(studentId: string, indicatorId: string, phase: "pretest" | "posttest", value: number, maxScore: number) {
    const assessmentId = phase === "pretest" ? initialData.pretestAssessmentId : initialData.posttestAssessmentId;
    if (!assessmentId) return;
    const safe = Math.max(0, Math.min(maxScore, Math.round(value)));
    setScores((prev) => {
      const studentMap = { ...(prev[studentId] ?? {}) };
      const cur = studentMap[indicatorId] ?? { pretest: null, posttest: null };
      studentMap[indicatorId] = { ...cur, [phase]: safe };
      return { ...prev, [studentId]: studentMap };
    });
    scheduleSave({ assessmentId, studentId, indicatorId, score: safe });
  }

  const maxTotal = indicators.reduce((a, b) => a + b.maxScore, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#0F766E]">Penilaian</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1F2937]">Tes Ennis — Mode SpeedGrader</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Koreksi jawaban Pretest & Posttest berdampingan, beri skor per indikator, dan lihat N-Gain (Hake) otomatis.
            {initialData.moduleTitle ? <span className="text-[#4B5563]"> Modul: <span className="font-medium">{initialData.moduleTitle}</span></span> : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => exportExcel(initialData, scores)} className="inline-flex items-center gap-2 rounded-xl border border-[#D7E7D0] bg-white px-3 py-2 text-sm font-medium text-[#1F7A3A] hover:bg-[#F3FAF1]">
            <FileSpreadsheet className="size-4" /> Excel
          </button>
          <button type="button" onClick={() => exportPdf(initialData, scores)} className="inline-flex items-center gap-2 rounded-xl border border-[#F2D7D7] bg-white px-3 py-2 text-sm font-medium text-[#B42318] hover:bg-[#FFF5F5]">
            <Printer className="size-4" /> PDF
          </button>
          <button type="button" onClick={() => exportDoc(initialData, scores)} className="inline-flex items-center gap-2 rounded-xl border border-[#D7E3F8] bg-white px-3 py-2 text-sm font-medium text-[#2457B2] hover:bg-[#F4F8FF]">
            <FileText className="size-4" /> Word/Docs
          </button>
        </div>
      </div>

      {loadError ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{loadError}</div> : null}

      {!initialData.pretestAssessmentId || !initialData.posttestAssessmentId ? (
        <div className="rounded-2xl border border-[#E7E2D9] bg-white p-6 text-sm text-[#6B7280]">
          Belum ada konteks assessment pretest/posttest untuk dinilai. Buat modul dulu di menu <span className="font-medium text-[#1F2937]">Modul & Materi</span>, lalu buka halaman ini lagi (assessment pretest/posttest akan disiapkan otomatis).
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
          {/* Sidebar kiri */}
          <aside className="rounded-2xl border border-[#E7E2D9] bg-white shadow-sm overflow-hidden">
            <div className="border-b border-[#EFEAE2] p-4">
              <p className="text-sm font-semibold text-[#1F2937]">Daftar Murid</p>
              <p className="mt-0.5 text-xs text-[#6B7280]">{students.length} murid</p>
              <div className="relative mt-3">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8A9490]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari murid untuk dinilai..."
                  className="h-10 w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] pr-3 pl-9 text-sm outline-none focus:border-[#0F766E]"
                />
              </div>
            </div>
            <div className="max-h-[70vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-sm text-[#6B7280]">Tidak ada murid.</p>
              ) : filtered.map((s) => {
                const done = countGraded(s.id);
                const total = indicators.length;
                const pct = total > 0 ? (done / total) * 100 : 0;
                const active = selected?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedId(s.id)}
                    className={cn(
                      "w-full rounded-xl border px-3 py-3 text-left transition-colors mb-1.5",
                      active ? "border-[#BFE3CF] bg-[#F3FAF8] ring-1 ring-[#0F766E]/20" : "border-transparent hover:bg-[#FAF8F4]"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#1F2937]">{s.name}</p>
                        <p className="mt-0.5 text-[11px] text-[#6B7280]">{s.loginId}</p>
                      </div>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold", done === total && total > 0 ? "bg-[#EAF8EF] text-[#1F994D]" : "bg-[#F3EFE6] text-[#6B7280]")}>
                        {done}/{total} dinilai
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-[#ECE7DE]">
                      <div className="h-1.5 rounded-full bg-[#0F766E] transition-all" style={{ width: `${pct}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Panel utama */}
          <section className="space-y-4 min-w-0">
            {selected && selectedSummary ? (
              <>
                <div className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-[#1F2937]">{selected.name}</h2>
                        <span className="rounded-full bg-[#F3EFE6] px-2.5 py-0.5 text-xs font-medium text-[#6B7280]">{selected.loginId}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#6B7280]">Skala Penilaian: 0–{maxTotal} ({indicators.length} Indikator × {indicators[0]?.maxScore ?? 12})</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      {saveState === "saving" ? <><LoaderCircle className="size-3.5 animate-spin text-[#0F766E]" /><span className="text-[#6B7280]">{saveMsg}</span></> : null}
                      {saveState === "saved" ? <><CheckCircle2 className="size-3.5 text-[#1F994D]" /><span className="text-[#1F994D]">{saveMsg}</span></> : null}
                      {saveState === "error" ? <><TriangleAlert className="size-3.5 text-[#DC1E4C]" /><span className="text-[#DC1E4C]">{saveMsg}</span></> : null}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <div className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Pretest</p>
                      <p className="mt-1 text-2xl font-semibold text-[#1F2937]">{selectedSummary.pretestScore}<span className="text-sm font-normal text-[#8A9490]">/{maxTotal}</span></p>
                    </div>
                    <div className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Posttest</p>
                      <p className="mt-1 text-2xl font-semibold text-[#1F2937]">{selectedSummary.posttestScore}<span className="text-sm font-normal text-[#8A9490]">/{maxTotal}</span></p>
                    </div>
                    <div className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">N-Gain (Hake)</p>
                      <p className="mt-1 text-2xl font-semibold text-[#1F2937]">{selectedSummary.gain === null ? "—" : selectedSummary.gain.toFixed(3)}</p>
                    </div>
                    <div className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-3">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#6B7280]">Kategori</p>
                      <span className={cn("mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold", categoryTone(selectedSummary.category))}>
                        {selectedSummary.category === "Belum ada" ? "Belum ada" : `${selectedSummary.category} (${selectedSummary.category === "Tinggi" ? "g ≥ 0,7" : selectedSummary.category === "Sedang" ? "0,3 ≤ g < 0,7" : "g < 0,3"})`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {indicators.map((ind, idx) => {
                    const s = getScore(selected.id, ind.id);
                    const qNum = idx + 1;
                    const preCode = `A${qNum}`;
                    const postCode = `B${qNum}`;
                    const preAns = initialData.answers[selected.id]?.pretest?.[preCode] ?? "";
                    const postAns = initialData.answers[selected.id]?.posttest?.[postCode] ?? "";
                    return (
                      <div key={ind.id} className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F0FDFA] text-[11px] font-bold text-[#0F766E]">{qNum}</span>
                              <h3 className="text-sm font-semibold text-[#1F2937]">{ind.name}</h3>
                              {ind.taxonomy ? <span className="rounded-full bg-[#F3EFE6] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">{ind.taxonomy}</span> : null}
                            </div>
                            <p className="mt-1 text-xs text-[#8A9490]">Soal {preCode} (Pretest) / {postCode} (Posttest) • Skor 0–{ind.maxScore}</p>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-4 lg:grid-cols-2">
                          <div className="rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-4">
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Pretest — {preCode}</p>
                              <span className="text-[11px] text-[#8A9490]">Skor: <span className="font-semibold text-[#1F2937]">{s.pretest ?? "-"}</span></span>
                            </div>
                            <div className="rounded-lg bg-white border border-[#EFEAE2] px-3 py-2 min-h-[56px]">
                              <p className="whitespace-pre-wrap text-sm text-[#374151]">{preAns || <span className="text-[#9CA3AF]">(Belum ada jawaban)</span>}</p>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {Array.from({ length: ind.maxScore + 1 }, (_, n) => n).map((n) => (
                                <button key={n} type="button" className={pillClass(s.pretest === n)} onClick={() => setIndicatorScore(selected.id, ind.id, "pretest", n, ind.maxScore)} aria-pressed={s.pretest === n}>{n}</button>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-xl border border-[#DCEFEB] bg-[#F6FBFA] p-4">
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">Posttest — {postCode}</p>
                              <span className="text-[11px] text-[#8A9490]">Skor: <span className="font-semibold text-[#1F2937]">{s.posttest ?? "-"}</span></span>
                            </div>
                            <div className="rounded-lg bg-white border border-[#DCEFEB] px-3 py-2 min-h-[56px]">
                              <p className="whitespace-pre-wrap text-sm text-[#374151]">{postAns || <span className="text-[#9CA3AF]">(Belum ada jawaban)</span>}</p>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {Array.from({ length: ind.maxScore + 1 }, (_, n) => n).map((n) => (
                                <button key={n} type="button" className={pillClass(s.posttest === n)} onClick={() => setIndicatorScore(selected.id, ind.id, "posttest", n, ind.maxScore)} aria-pressed={s.posttest === n}>{n}</button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-[#E7E2D9] bg-white p-6 text-sm text-[#6B7280]">Pilih murid untuk mulai menilai.</div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function StudentAnswersPanel({
  studentName,
  pretest,
  posttest,
}: {
  studentName: string;
  pretest: Record<string, string>;
  posttest: Record<string, string>;
}) {
  const [tab, setTab] = React.useState<"pretest" | "posttest">("pretest");
  const entries = Object.entries(tab === "pretest" ? pretest : posttest).sort((a, b) => a[0].localeCompare(b[0], undefined, { numeric: true }));
  const hasPre = Object.keys(pretest).length > 0;
  const hasPost = Object.keys(posttest).length > 0;

  return (
    <div className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#1F2937]">Jawaban Murid — untuk Koreksi</h3>
          <p className="mt-1 text-xs text-[#6B7280]">Lihat jawaban {studentName} pada Pretest/Posttest, lalu beri skor indikator di bawah.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setTab("pretest")} className={cn("rounded-lg px-3 py-1.5 text-xs font-semibold border", tab === "pretest" ? "bg-[#1B6463] text-white border-[#1B6463]" : "bg-white text-[#6B7280] border-[#E5DCD3]")}>
            Pretest (A) {hasPre ? "• ada" : "• kosong"}
          </button>
          <button type="button" onClick={() => setTab("posttest")} className={cn("rounded-lg px-3 py-1.5 text-xs font-semibold border", tab === "posttest" ? "bg-[#1B6463] text-white border-[#1B6463]" : "bg-white text-[#6B7280] border-[#E5DCD3]")}>
            Posttest (B) {hasPost ? "• ada" : "• kosong"}
          </button>
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-[#D8D2C9] bg-[#FAF8F4] px-4 py-6 text-sm text-[#6B7280]">
          Belum ada jawaban {tab === "pretest" ? "Pretest (Bentuk A)" : "Posttest (Bentuk B)"} dari murid ini.
        </div>
      ) : (
        <div className="mt-4 space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {entries.map(([code, answer]) => (
            <div key={code} className="rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-3">
              <p className="text-xs font-semibold text-[#0F766E]">{code}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-[#374151]">{answer}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
