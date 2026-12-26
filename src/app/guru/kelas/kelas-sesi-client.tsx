"use client";

import * as React from "react";
import { KeyRound, Pencil, Plus, Search, Trash2, X, LoaderCircle } from "lucide-react";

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
  { id: "pretest", code: "PRETEST", title: "Pretest — Tes Berpikir Kritis (Ennis) Bentuk A", isOpen: true },
  { id: "posttest", code: "POSTTEST", title: "Posttest — Tes Berpikir Kritis (Ennis) Bentuk B", isOpen: false },
];

const PRETEST_OPTIONS = [
  "Bentuk A (15 Soal Uraian)",
  "Bentuk B (15 Soal Uraian)",
  "Bentuk C (12 Soal Uraian)",
];

const POSTTEST_OPTIONS = [
  "Bentuk A (15 Soal Uraian)",
  "Bentuk B (15 Soal Uraian)",
  "Bentuk C (12 Soal Uraian)",
];

function emptyForm(): StudentForm {
  return { loginId: "", fullName: "", group: "", consent: false, classId: "" };
}

function loadSessions() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as {
      sessions?: SessionItem[];
      pretestPackage?: string;
      posttestPackage?: string;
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
  const [pretestPackage, setPretestPackage] = React.useState(PRETEST_OPTIONS[0]);
  const [posttestPackage, setPosttestPackage] = React.useState(POSTTEST_OPTIONS[1]);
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
    const saved = loadSessions();
    if (saved?.pretestPackage) setPretestPackage(saved.pretestPackage);
    if (saved?.posttestPackage) setPosttestPackage(saved.posttestPackage);
    setMeta(loadMeta());
    setHydrated(true);
  }, [initialSessionControls]);

  React.useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ pretestPackage, posttestPackage })
    );
  }, [pretestPackage, posttestPackage, hydrated]);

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
        const res = await updateStudentAction({ id: editingId, loginId, fullName, classId, groupName: group });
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
        const res = await createStudentAction({ loginId, fullName, classId, groupName: group });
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
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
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
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kelas</th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Kelompok</th>
                <th className="px-6 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Persetujuan Orang Tua</th>
                <th className="px-6 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E2D9] bg-white">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#6B7280]">
                    {rows.length === 0
                      ? "Belum ada data murid. Klik \"Tambah Murid\" untuk menambahkan."
                      : "Tidak ada murid yang cocok dengan filter."}
                  </td>
                </tr>
              ) : (
                filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-[#FAF8F4]/60">
                    <td className="px-6 py-4 font-mono text-sm font-bold text-[#1F2937]">{student.loginId}</td>
                    <td className="px-6 py-4 text-sm font-semibold text-[#1F2937]">{student.fullName}</td>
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
                          disabled={resettingId===student.id}
                          className="inline-flex size-8 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#F0FDFA] hover:text-[#0F766E] disabled:opacity-60"
                          aria-label={`Reset PIN ${student.fullName}`}
                          title="Reset PIN"
                        >
                          {resettingId===student.id ? <LoaderCircle className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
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
