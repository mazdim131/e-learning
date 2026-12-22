"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileQuestion, Plus, Trash2, LoaderCircle } from "lucide-react";
import { createAssessmentAction, deleteAssessmentAction, updateAssessmentStatusAction } from "./actions";

export type AssessmentRow = {
  id: string;
  moduleTitle: string;
  type: string;
  phase: string;
  status: string;
  questionCount: number;
};

export type ModuleOption = { id: string; title: string };

export default function TugasClient({
  initialAssessments,
  modules,
  dbError,
}: {
  initialAssessments: AssessmentRow[];
  modules: ModuleOption[];
  dbError: string | null;
}) {
  const router = useRouter();
  const [moduleId, setModuleId] = React.useState(modules[0]?.id ?? "");
  const [type, setType] = React.useState("tugas");
  const [phase, setPhase] = React.useState("formative");
  const [busy, setBusy] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setNotice(null);
    try {
      const res = await createAssessmentAction({ moduleId, type, phase });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setNotice({ type: "ok", text: "Tugas/assessment berhasil dibuat." });
      router.refresh();
    } finally { setBusy(false); }
  }

  async function setStatus(id: string, status: string) {
    const res = await updateAssessmentStatusAction({ id, status });
    if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
    router.refresh();
  }

  async function remove(id: string) {
    if (!confirm("Hapus tugas/assessment ini?")) return;
    setDeletingId(id);
    setNotice(null);
    try {
      const res = await deleteAssessmentAction({ id });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setNotice({ type: "ok", text: "Tugas/assessment berhasil dihapus." });
      router.refresh();
    } catch {
      setNotice({ type: "err", text: "Gagal menghapus tugas/assessment." });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Tugas & Assessment</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Buat dan kelola tugas/assessment berbasis modul (data nyata dari database).</p>
      </div>

      {dbError ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{dbError}</div> : null}
      {notice ? <div className={`rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{notice.text}</div> : null}

      <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-[#1F2937]">Buat Tugas / Assessment</h2>
        <form onSubmit={create} className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Modul</label>
            <select value={moduleId} onChange={(e) => setModuleId(e.target.value)} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]">
              <option value="">Pilih modul...</option>
              {modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
            {modules.length === 0 ? <p className="mt-1 text-xs text-[#8A9490]">Belum ada modul. Buat modul dulu di menu Modul & Materi.</p> : null}
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Tipe</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]">
              <option value="tugas">Tugas</option>
              <option value="kuis">Kuis</option>
              <option value="praktikum">Praktikum</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Fase</label>
            <select value={phase} onChange={(e) => setPhase(e.target.value)} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]">
              <option value="formative">Formatif</option>
              <option value="summative">Sumatif</option>
              <option value="pretest">Pretest</option>
              <option value="posttest">Posttest</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={busy || !moduleId} className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-60">
              {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />} {busy ? "Menyimpan..." : "Buat"}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-[#E7E2D9] bg-white shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E7E2D9]">
          <h2 className="text-base font-semibold text-[#1F2937]">Daftar Tugas / Assessment ({initialAssessments.length})</h2>
          <p className="mt-1 text-xs text-[#6B7280]">Atur kemunculan (status) di sini. Kelola pertanyaan lewat tombol &quot;Pertanyaan&quot;.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-[#F3EFE6]">
              <tr>
                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Modul</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Tipe</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Fase</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Pertanyaan</th>
                <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Status / Kemunculan</th>
                <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFE8DD]">
              {initialAssessments.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-[#6B7280]">Belum ada tugas/assessment. Buat dari form di atas.</td></tr>
              ) : initialAssessments.map((a) => (
                <tr key={a.id} className="hover:bg-[#FAF8F4]/60">
                  <td className="px-5 py-4 font-medium text-[#1F2937]">{a.moduleTitle}</td>
                  <td className="px-5 py-4 text-[#6B7280]">{a.type}</td>
                  <td className="px-5 py-4 text-[#6B7280]">{a.phase}</td>
                  <td className="px-5 py-4 text-[#6B7280]">{a.questionCount}</td>
                  <td className="px-5 py-4">
                    <select value={a.status} onChange={(e) => void setStatus(a.id, e.target.value)} className="rounded-lg border border-[#E7E2D9] bg-white px-2 py-1.5 text-xs text-[#1F2937]">
                      <option value="draft">Draft (disembunyikan)</option>
                      <option value="published">Published (tampil ke murid)</option>
                      <option value="closed">Closed (ditutup)</option>
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/guru/tugas/${a.id}/pertanyaan`} className="inline-flex items-center gap-1 rounded-lg border border-[#E7E2D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1F2937] hover:bg-[#FAF8F4]">
                        <FileQuestion className="size-3.5" /> Pertanyaan
                      </Link>
                      <button type="button" disabled={deletingId===a.id} onClick={() => void remove(a.id)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-[#DC1E4C] hover:bg-red-50 disabled:opacity-60">
                        {deletingId===a.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} {deletingId===a.id ? "Menghapus..." : "Hapus"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
