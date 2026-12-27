"use client";

import * as React from "react";
import { CheckCircle2, TriangleAlert, Download, FileSpreadsheet, FileText, Printer } from "lucide-react";
import { KeyRound, Pencil, Plus, Search, Trash2, X, LoaderCircle } from "lucide-react";

import { calcStudentSummary, type EnnisIndicatorDef, type IndicatorScore } from "@/lib/ennis";
import { saveIndicatorScoreAction } from "@/server/ennis-actions";

import { cn } from "@/lib/utils";
import {
  createStudentAction,
  deleteStudentAction,
  resetStudentPinAction,
  updateStudentAction,
} from "./actions";
import { setSessionControlAction } from "./session-actions";

export type DbStudent = {
  id: string;
  loginId: string;
  fullName: string;
  anonCode: string;
  isActive: boolean;
  classId: string;
  className: string;
  groupName: string;
};

type ClassOption = { id: string; name: string };

type SessionItem = {
  id: string;
  code: string;
  title: string;
  isOpen: boolean;
};

type StudentMeta = {
  group: string;
  consent: boolean;
};

type StudentView = DbStudent & StudentMeta;

type StudentForm = {
  loginId: string;
  fullName: string;
  anonCode: string;
  group: string;
  consent: boolean;
  classId: string;
};

const STORAGE_KEY = "calm-focus-lab-kelas-sesi-v1";
const META_KEY = "calm-focus-lab-student-meta-v1";

const DEFAULT_SESSIONS: SessionItem[] = [
  { id: "lkpd-1", code: "LKPD 1", title: "Apa Isi Jajananku? — Klasifikasi Zat Aditif & Kode INS", isOpen: true },
  { id: "lkpd-2", code: "LKPD 2", title: "Layak Dimakan atau Tidak? — Uji Kertas Kunyit & Kalkulator ADI", isOpen: true },
  { id: "lkpd-3", code: "LKPD 3", title: "Vape Itu Cuma Uap Air, Kan? — Penyelidikan Jigsaw Zat Adiktif", isOpen: true },
  { id: "lkpd-4", code: "LKPD 4", title: "Apa Keputusanku? — Matriks Keputusan & Komitmen", isOpen: false },
];

// export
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
  function emptyForm(): StudentForm {
    return { loginId: "", fullName: "", anonCode: "", group: "", consent: false, classId: "" };
  }

  function loadSessions() {
    if (typeof window === "undefined") return null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as {
        sessions?: SessionItem[];
      };
    } catch {
      return null;
    }
  }

  function loadMeta(): Record<string, StudentMeta> {
    if (typeof window === "undefined") return {};
    try {
      const raw = window.localStorage.getItem(META_KEY);
      if (!raw) return {};
      return JSON.parse(raw) as Record<string, StudentMeta>;
    } catch {
      return {};
    }
  }

  function saveMeta(meta: Record<string, StudentMeta>) {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  }

  export default function KelasSesiClient({
    initialStudents,
    classes,
    dbError,
    initialSessionControls,
  }: {
    initialStudents: DbStudent[];
    classes: ClassOption[];
    dbError: string | null;
    initialSessionControls?: { id: string; isOpen: boolean }[];
  }) {
    const [sessions, setSessions] = React.useState<SessionItem[]>(DEFAULT_SESSIONS);
    const [students, setStudents] = React.useState<DbStudent[]>(initialStudents);
    const [meta, setMeta] = React.useState<Record<string, StudentMeta>>({});
    const [hydrated, setHydrated] = React.useState(false);

    // filter
    const [query, setQuery] = React.useState("");

    // modal
    const [modalOpen, setModalOpen] = React.useState(false);
    const [editingId, setEditingId] = React.useState<string | null>(null);
    const [form, setForm] = React.useState<StudentForm>(emptyForm());
    const [formError, setFormError] = React.useState<string | null>(null);
    const [saving, setSaving] = React.useState(false);

    // notice / delete
    const [notice, setNotice] = React.useState<{ title: string; message: string } | null>(null);
    const [deleteTarget, setDeleteTarget] = React.useState<StudentView | null>(null);
    const [deleting, setDeleting] = React.useState(false);
    const [resettingId, setResettingId] = React.useState<string | null>(null);

    React.useEffect(() => {
      // Sesi (buka/tutup) sekarang dari server (DB) agar berlaku ke murid.
      if (initialSessionControls?.length) {
        const map = new Map(initialSessionControls.map((s) => [s.id, !!s.isOpen]));
        setSessions((prev) => prev.map((s) => ({ ...s, isOpen: map.has(s.id) ? !!map.get(s.id) : s.isOpen })));
      }
      setMeta(loadMeta());
      setHydrated(true);
    }, [initialSessionControls]);

    React.useEffect(() => {
      // sync when server re-renders with fresh data
      setStudents(initialStudents);
    }, [initialStudents]);

    const rows: StudentView[] = React.useMemo(() => {
      return students.map((s) => ({
        ...s,
        group: s.groupName || meta[s.id]?.group || "-",
        consent: meta[s.id]?.consent ?? false,
      }));
    }, [students, meta]);

    const filtered = React.useMemo(() => {
      const q = query.trim().toLowerCase();
      if (!q) return rows;
      return rows.filter((s) => {
        return (
          s.fullName.toLowerCase().includes(q) ||
          s.loginId.toLowerCase().includes(q) ||
          s.group.toLowerCase().includes(q) ||
          (s.className ?? "").toLowerCase().includes(q)
        );
      });
    }, [rows, query]);

    const [page, setPage] = React.useState(1);
    const pageSize = 5;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const safePage = Math.min(page, totalPages);
    const paged = React.useMemo(() => {
      const start = (safePage - 1) * pageSize;
      return filtered.slice(start, start + pageSize);
    }, [filtered, safePage]);

    React.useEffect(() => { setPage(1); }, [query]);

    const toggleSession = async (id: string) => {
      const current = sessions.find((s) => s.id === id);
      const nextOpen = !(current?.isOpen ?? false);
      setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, isOpen: nextOpen } : s)));
      try {
        await setSessionControlAction({ id, isOpen: nextOpen });
      } catch {
        // rollback on failure
        setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, isOpen: !nextOpen } : s)));
        setNotice({ title: "Gagal menyimpan pengaturan sesi", message: "Cek koneksi/database lalu coba lagi." });
      }
    };

    const toggleConsent = (student: StudentView) => {
      setMeta((prev) => {
        const next = {
          ...prev,
          [student.id]: {
            group: prev[student.id]?.group ?? student.group,
            consent: !(prev[student.id]?.consent ?? student.consent),
          },
        };
        saveMeta(next);
        return next;
      });
    };

    const openAddModal = () => {
      setEditingId(null);
      setForm(emptyForm());
      setFormError(null);
      setModalOpen(true);
    };

    const openEditModal = (student: StudentView) => {
      setEditingId(student.id);
      setForm({
        loginId: student.loginId,
        fullName: student.fullName,
        anonCode: student.anonCode ?? "",
        group: student.groupName || (student.group === "-" ? "" : student.group),
        consent: student.consent,
        classId: student.classId ?? "",
      });
      setFormError(null);
      setModalOpen(true);
    };

    const closeModal = () => {
      if (saving) return;
      setModalOpen(false);
      setFormError(null);
    };

    const submitForm = async (e: React.FormEvent) => {
      e.preventDefault();
      const loginId = form.loginId.trim();
      const fullName = form.fullName.trim();
      const anonCode = form.anonCode.trim();
      const group = form.group.trim();
      const classId = form.classId;

      if (!loginId || !fullName) {
        setFormError("ID login dan nama murid wajib diisi.");
        return;
      }

      setSaving(true);
      setFormError(null);

      try {
        if (editingId) {
          const res = await updateStudentAction({ id: editingId, loginId, fullName, anonCode, classId, groupName: group });
          if (!res.ok) {
            setFormError(res.error);
            return;
          }
          setStudents((prev) => prev.map((s) => (s.id === editingId ? res.data : s)));
          setMeta((prev) => {
            const next = { ...prev, [editingId]: { group, consent: form.consent } };
            saveMeta(next);
            return next;
          });
          setModalOpen(false);
        } else {
          const res = await createStudentAction({ loginId, fullName, anonCode, classId, groupName: group });
          if (!res.ok) {
            setFormError(res.error);
            return;
          }
          const created = res.data.student;
          setStudents((prev) => [created, ...prev]);
          setMeta((prev) => {
            const next = { ...prev, [created.id]: { group, consent: form.consent } };
            saveMeta(next);
            return next;
          });
          setModalOpen(false);
          setNotice({
            title: "Murid berhasil ditambahkan",
            message: `Akun untuk ${created.fullName} berhasil dibuat.\n\nID Login: ${created.loginId}\nPIN awal: ${res.data.pin}\n\nSimpan PIN ini sekarang dan bagikan ke murid secara aman. PIN tidak ditampilkan lagi.`,
          });
        }
      } finally {
        setSaving(false);
      }
    };

    const handleResetPin = async (student: StudentView) => {
      setResettingId(student.id);
      try {
        const res = await resetStudentPinAction({ id: student.id });
        if (!res.ok) {
          setNotice({ title: "Gagal reset PIN", message: res.error });
          return;
        }
        setNotice({
          title: "PIN berhasil direset",
          message: `PIN baru untuk ${res.data.fullName} (${res.data.loginId}) adalah: ${res.data.pin}\n\nSimpan dan bagikan PIN ini secara aman. PIN tidak ditampilkan lagi.`,
        });
      } finally {
        setResettingId(null);
      }
    };

    const confirmDelete = async () => {
      if (!deleteTarget) return;
      setDeleting(true);
      try {
        const res = await deleteStudentAction({ id: deleteTarget.id });
        if (!res.ok) {
          setNotice({ title: "Gagal menghapus murid", message: res.error });
          return;
        }
        setStudents((prev) => prev.filter((s) => s.id !== deleteTarget.id));
        setMeta((prev) => {
          const next = { ...prev };
          delete next[deleteTarget.id];
          saveMeta(next);
          return next;
        });
        setDeleteTarget(null);
      } finally {
        setDeleting(false);
      }
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2937]">Kelas &amp; Sesi</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Atur akses sesi pembelajaran, paket soal Ennis, akun murid, dan persetujuan etika riset.
          </p>
        </div>

        {dbError ? (
          <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-sm text-[#92400E]">
            {dbError}
          </div>
        ) : null}

        {/* Kartu 1: Kontrol Sesi Pembelajaran & Tes */}
        <section className="rounded-2xl border border-[#E7E2D9] bg-[#FFFFFF] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <h2 className="mb-4 text-base font-bold text-[#1F2937]">Kontrol Sesi Pembelajaran &amp; Tes</h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-4 transition-colors",
                  session.isOpen
                    ? "border-[#E7E2D9] bg-[#FFFFFF]"
                    : "border-[#FECDD3] bg-[#FFF1F2]"
                )}
              >
                <div className="min-w-0 pr-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1F2937]">{session.code}</span>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                        session.isOpen
                          ? "bg-[#DCFCE7] text-[#16A34A]"
                          : "bg-[#FFE4E6] text-[#E11D48]"
                      )}
                    >
                      {session.isOpen ? "DIBUKA" : "DITUTUP"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#1F2937]">{session.title}</p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={session.isOpen}
                  aria-label={`Toggle sesi ${session.code}`}
                  onClick={() => toggleSession(session.id)}
                  className={cn(
                    "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E]/30",
                    session.isOpen ? "bg-[#0F766E]" : "bg-[#D6D3CD]"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block size-5 transform rounded-full bg-white shadow-sm transition-transform",
                      session.isOpen ? "translate-x-6" : "translate-x-1"
                    )}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Kartu 2: Daftar Akun Murid & Etika Riset */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-[#E7E2D9] bg-[#FFFFFF] shadow-[0_4px_20px_rgba(0,0,0,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-6 px-6 py-4">
            <div>
              <h2 className="text-base font-bold text-[#1F2937]">Daftar Akun Murid &amp; Etika Riset</h2>
              <p className="mt-1 text-xs text-[#6B7280]">
                Akun murid disimpan di database. ID Login dipakai murid untuk masuk.
              </p>
            </div>


            <button
              type="button"
              onClick={openAddModal}
              disabled={!!dbError}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Plus className="size-4" aria-hidden="true" />
              Tambah Murid
            </button>
          </div>

          <div className="border-t border-[#E7E2D9] px-6 py-4">
            <label className="relative block max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter murid (nama, ID login, kelompok)..."
                className="h-10 w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] pr-3 pl-9 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
              />
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full border-t border-[#E7E2D9]">
              <thead className="bg-[#F3EFE6]">
                <tr>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">ID Login</th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Nama Murid</th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kode Anonim</th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kelas</th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kelompok</th>
                  <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Persetujuan Orang Tua</th>
                  <th className="px-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E2D9] bg-white">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-sm text-[#6B7280]">
                      {rows.length === 0
                        ? "Belum ada data murid. Klik \"Tambah Murid\" untuk menambahkan."
                        : "Tidak ada murid yang cocok dengan filter."}
                    </td>
                  </tr>
                ) : (
                  paged.map((student) => (
                    <tr key={student.id} className="hover:bg-[#FAF8F4]/60">
                      <td className="px-6 py-4 font-mono text-sm font-bold text-[#1F2937]">{student.loginId}</td>
                      <td className="px-6 py-4 text-sm font-semibold text-[#1F2937]">{student.fullName}</td>
                      <td className="px-6 py-4 text-sm text-[#6B7280]">{student.anonCode || "-"}</td>
                      <td className="px-6 py-4 text-sm text-[#6B7280]">{student.className || "-"}</td>
                      <td className="px-6 py-4 text-sm text-[#6B7280]">{student.group}</td>
                      <td className="px-6 py-4">
                        <button
                          type="button"
                          onClick={() => toggleConsent(student)}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                            student.consent
                              ? "bg-[#DCFCE7] text-[#16A34A] hover:bg-[#BBF7D0]"
                              : "bg-[#F3EFE6] text-[#6B7280] hover:bg-[#EAE5D8]"
                          )}
                          title={student.consent ? "Klik untuk mengubah menjadi dikecualikan" : "Klik untuk menyetujui"}
                        >
                          {student.consent ? "Disetujui (Ikut Ekspor)" : "Dikecualikan"}
                        </button>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F0FDFA] hover:text-[#0F766E]"
                            aria-label={`Edit ${student.fullName}`}
                            title="Edit Murid"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleResetPin(student)}
                            disabled={resettingId === student.id}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F0FDFA] hover:text-[#0F766E] disabled:opacity-60"
                            aria-label={`Reset PIN ${student.fullName}`}
                            title="Reset PIN"
                          >
                            {resettingId === student.id ? <LoaderCircle className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(student)}
                            className="inline-flex size-8 items-center justify-center rounded-lg text-[#E11D48] transition-colors hover:bg-[#FFF1F2] hover:text-[#BE123C]"
                            aria-label={`Hapus ${student.fullName}`}
                            title="Hapus Murid"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 ? (
            <div className="flex flex-col gap-3 border-t border-[#E7E2D9] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#6B7280]">
                Menampilkan {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} dari {filtered.length} murid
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

        {/* Modal Tambah/Edit Murid */}
        {modalOpen ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <button
              type="button"
              aria-label="Tutup modal"
              className="absolute inset-0 bg-[#1F2937]/30"
              onClick={closeModal}
            />
            <div className="relative z-10 w-full max-w-lg rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-[#1F2937]">
                    {editingId ? "Edit Murid" : "Tambah Murid"}
                  </h3>
                  <p className="mt-1 text-sm text-[#6B7280]">
                    {editingId
                      ? "Perbarui data akun murid. ID login digunakan untuk masuk."
                      : "Buat akun murid baru. PIN awal akan dibuat otomatis dan ditampilkan sekali."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-[#E7E2D9] text-[#6B7280] hover:bg-[#FAF8F4] hover:text-[#1F2937]"
                  aria-label="Tutup"
                >
                  <X className="size-4" />
                </button>
              </div>

              <form onSubmit={submitForm} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="student-login" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    ID Login (untuk masuk)
                  </label>
                  <input
                    id="student-login"
                    value={form.loginId}
                    onChange={(e) => setForm((p) => ({ ...p, loginId: e.target.value }))}
                    placeholder="Contoh: M06 / S-906"
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 font-mono text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label htmlFor="student-name" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    Nama Lengkap
                  </label>
                  <input
                    id="student-name"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    placeholder="Nama murid"
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label htmlFor="student-anon" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    Kode Anon
                  </label>
                  <input
                    id="student-anon"
                    value={form.anonCode}
                    onChange={(e) => setForm((p) => ({ ...p, anonCode: e.target.value }))}
                    placeholder="Contoh: S-102"
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <label htmlFor="student-class" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    Kelas
                  </label>
                  <select
                    id="student-class"
                    value={form.classId}
                    onChange={(e) => setForm((p) => ({ ...p, classId: e.target.value }))}
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none focus:border-[#0F766E]"
                  >
                    <option value="">(Tanpa kelas)</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="student-group" className="mb-1.5 block text-xs font-medium text-[#6B7280]">
                    Kelompok
                  </label>
                  <input
                    id="student-group"
                    value={form.group}
                    onChange={(e) => setForm((p) => ({ ...p, group: e.target.value }))}
                    placeholder="Contoh: Kelompok 1"
                    className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-4 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E]"
                  />
                </div>

                <div>
                  <p className="mb-1.5 block text-xs font-medium text-[#6B7280]">Persetujuan Orang Tua</p>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, consent: !p.consent }))}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                      form.consent
                        ? "bg-[#DCFCE7] text-[#16A34A]"
                        : "bg-[#F3EFE6] text-[#6B7280]"
                    )}
                  >
                    {form.consent ? "Disetujui (Ikut Ekspor)" : "Dikecualikan"}
                  </button>
                </div>

                {formError ? (
                  <p className="rounded-xl border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-sm text-[#E11D48]">
                    {formError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className="rounded-full border border-[#E7E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#6B7280] hover:bg-[#FAF8F4] hover:text-[#1F2937] disabled:opacity-60"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-60"
                  >
                    {saving ? <><LoaderCircle className="size-4 animate-spin" /> Menyimpan...</> : editingId ? "Simpan Perubahan" : "Tambah Murid"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : null}

        {/* Modal Konfirmasi Hapus */}
        {deleteTarget ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <button
              type="button"
              aria-label="Tutup modal"
              className="absolute inset-0 bg-[#1F2937]/30"
              onClick={() => (deleting ? null : setDeleteTarget(null))}
            />
            <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
              <h3 className="text-lg font-bold text-[#1F2937]">Hapus Murid</h3>
              <p className="mt-2 text-sm leading-6 text-[#6B7280]">
                Yakin ingin menghapus <span className="font-semibold text-[#1F2937]">{deleteTarget.fullName}</span> ({deleteTarget.loginId})? Akun murid akan dihapus dari database.
              </p>
              <div className="mt-6 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  disabled={deleting}
                  className="rounded-full border border-[#E7E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#6B7280] hover:bg-[#FAF8F4] disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="inline-flex items-center gap-2 rounded-full bg-[#E11D48] px-4 py-2 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-60"
                >
                  {deleting ? <><LoaderCircle className="size-4 animate-spin" /> Menghapus...</> : "Hapus"}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {/* Modal Notice (Reset PIN / Info) */}
        {notice ? (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <button
              type="button"
              aria-label="Tutup modal"
              className="absolute inset-0 bg-[#1F2937]/30"
              onClick={() => setNotice(null)}
            />
            <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E7E2D9] bg-white p-6 shadow-[0_8px_30px_rgba(0,0,0,0.08)]">
              <h3 className="text-lg font-bold text-[#1F2937]">{notice.title}</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#6B7280]">{notice.message}</p>
              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]"
                >
                  Selesai
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    );
  }
