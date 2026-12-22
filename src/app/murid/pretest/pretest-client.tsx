"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Save, LoaderCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import { PRETEST_A, PRETEST_B, type PretestForm } from "@/lib/content/pretest";
import { loadPretestAnswersAction, savePretestAnswersAction, logPretestViolationAction } from "./actions";

function beepWarning() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = 880;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); ctx.close().catch(() => {}); }, 220);
  } catch {}
}

export default function PretestClient({ user }: { user: { id: string; name: string } }) {
  const [formId, setFormId] = React.useState<"A" | "B">("A");
  const [answers, setAnswers] = React.useState<Record<string, string>>({});
  const [savedAt, setSavedAt] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [violation, setViolation] = React.useState<string | null>(null);
  const [violationCount, setViolationCount] = React.useState(0);
  const form: PretestForm = formId === "A" ? PRETEST_A : PRETEST_B;
  const phase = formId === "A" ? "pretest" : "posttest";
  const storageKey = `eduguru_pretest_${user.id}_${formId}`;

  React.useEffect(() => {
    function trigger(msg: string, eventType?: string) {
      setViolationCount((c) => c + 1);
      setViolation(msg);
      beepWarning();
      if (eventType) {
        void logPretestViolationAction({ phase, eventType, detail: msg }).catch(() => {});
      }
    }
    const onVisibility = () => {
      if (document.hidden) trigger("Peringatan: kamu keluar dari tab/halaman tes. Tetap fokus pada halaman pretest/posttest.", "tab_hidden");
    };
    const onBlur = () => trigger("Peringatan: jendela tes kehilangan fokus. Jangan pindah aplikasi saat mengerjakan.", "window_blur");
    const onCopy = (e: ClipboardEvent) => { e.preventDefault(); trigger("Peringatan: aksi copy (Ctrl+C) tidak diizinkan saat tes.", "copy"); };
    const onCut = (e: ClipboardEvent) => { e.preventDefault(); trigger("Peringatan: aksi cut (Ctrl+X) tidak diizinkan saat tes.", "cut"); };
    const onPaste = (e: ClipboardEvent) => { e.preventDefault(); trigger("Peringatan: aksi paste (Ctrl+V) tidak diizinkan saat tes.", "paste"); };
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["c", "v", "x"].includes(k)) {
        e.preventDefault();
        const label = k === "c" ? "Ctrl+C (copy)" : k === "v" ? "Ctrl+V (paste)" : "Ctrl+X (cut)";
        trigger(`Peringatan: ${label} terdeteksi dan diblokir.`, k === "c" ? "copy" : k === "v" ? "paste" : "cut");
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("keydown", onKey);
    };
  }, [phase]);

  React.useEffect(() => {
    let alive = true;
    setLoading(true);
    setNotice(null);
    (async () => {
      // load from server first
      try {
        const res = await loadPretestAnswersAction(phase);
        if (!alive) return;
        if (res.ok && Object.keys(res.data.answers).length > 0) {
          setAnswers(res.data.answers);
          setSavedAt(new Date().toISOString());
          setLoading(false);
          return;
        }
      } catch {}
      // fallback local
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const p = JSON.parse(raw);
          if (alive) { setAnswers(p.answers ?? {}); setSavedAt(p.savedAt ?? null); }
        } else {
          if (alive) { setAnswers({}); setSavedAt(null); }
        }
      } catch { if (alive) setAnswers({}); }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; };
  }, [storageKey, phase]);

  async function save() {
    setSaving(true);
    setNotice(null);
    // always save local fallback
    const localPayload = { answers, savedAt: new Date().toISOString() };
    try { localStorage.setItem(storageKey, JSON.stringify(localPayload)); } catch {}
    try {
      const res = await savePretestAnswersAction({ phase, answers });
      if (!res.ok) {
        setSavedAt(localPayload.savedAt);
        setNotice({ type: "err", text: res.error + " (Draft lokal tetap tersimpan di perangkat.)" });
        return;
      }
      setSavedAt(localPayload.savedAt);
      setNotice({ type: "ok", text: "Progres jawaban berhasil disimpan." });
    } catch {
      setSavedAt(localPayload.savedAt);
      setNotice({ type: "err", text: "Gagal menyimpan ke server. Draft lokal tetap tersimpan di perangkat." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-dvh bg-[#F7F2E9] px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/murid/dashboard" className="inline-flex items-center gap-1 text-sm text-[#6B7280] hover:text-[#1B6463]"><ArrowLeft className="size-4" /> Kembali</Link>
            <h1 className="mt-2 text-xl font-semibold text-[#202938]">Tes Berpikir Kritis (Ennis)</h1>
            <p className="mt-1 text-sm text-[#737A80]">{user.name} • 15 soal uraian • Rubrik 0–4 • Skor maksimal 60</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={formId} onChange={e => setFormId(e.target.value as "A" | "B")} className="rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm">
              <option value="A">Pretest (Bentuk A)</option>
              <option value="B">Posttest (Bentuk B)</option>
            </select>
            <button onClick={save} disabled={saving || loading} className="inline-flex items-center gap-2 rounded-xl bg-[#1B6463] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {saving ? <><LoaderCircle className="size-4 animate-spin" /> Menyimpan...</> : <><Save className="size-4" /> Simpan Progres</>}
            </button>
          </div>
        </div>

        {violation ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-start gap-2">
            <AlertTriangle className="size-4 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold">Mode Tes Aktif (Peringatan #{violationCount})</p>
              <p className="mt-0.5">{violation}</p>
              <p className="mt-1 text-xs text-red-700">Aktivitas keluar tab, copy/paste/cut dipantau dan diblokir.</p>
            </div>
            <button type="button" onClick={() => setViolation(null)} className="text-xs font-medium underline">Tutup</button>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-start gap-2">
            <AlertTriangle className="size-4 mt-0.5 shrink-0" />
            <p><span className="font-semibold">Mode Tes Aktif:</span> jangan keluar tab dan jangan gunakan Ctrl+C / Ctrl+V / Ctrl+X. Pelanggaran akan diperingatkan dengan bunyi.</p>
          </div>
        )}

        {notice ? (
          <div className={`mt-4 rounded-xl border px-4 py-3 text-sm flex items-start gap-2 ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
            {notice.type === "ok" ? <CheckCircle2 className="size-4 mt-0.5 shrink-0" /> : <AlertTriangle className="size-4 mt-0.5 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-6 rounded-2xl border border-[#E5DCD3] bg-white p-8 text-center text-sm text-[#6B7280]">Memuat pertanyaan...</div>
        ) : (
          <div className="mt-4 space-y-4">
            {form.questions.map((q, idx) => (
              <div key={q.code} className="rounded-2xl border border-[#E5DCD3] bg-white p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#1B6463]/10 px-2.5 py-1 text-[11px] font-semibold text-[#1B6463]">Soal {idx + 1} / 15 • {q.code}</span>
                  <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-[11px] text-[#6B7280]">{q.indikator}</span>
                  <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-[11px] text-[#6B7280]">{q.level}</span>
                </div>
                <p className="mt-3 text-sm leading-6 text-[#1F2937]">{q.prompt}</p>
                {q.table ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-sm border border-[#E5DCD3]">
                      <thead className="bg-[#FAF8F4]"><tr>{q.table.headers.map(h => <th key={h} className="border-b border-[#E5DCD3] px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead>
                      <tbody>{q.table.rows.map((row, i) => <tr key={i} className="odd:bg-white even:bg-[#FCFAF7]">{row.map((cell, j) => <td key={j} className="border-b border-[#EFEAE2] px-3 py-2">{cell}</td>)}</tr>)}</tbody>
                    </table>
                  </div>
                ) : null}
                <textarea
                  value={answers[q.code] ?? ""}
                  onChange={e => setAnswers(a => ({ ...a, [q.code]: e.target.value }))}
                  rows={4}
                  placeholder="Tulis jawabanmu..."
                  className="mt-4 w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#1B6463]"
                />
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button onClick={save} disabled={saving || loading} className="inline-flex items-center gap-2 rounded-xl bg-[#1B6463] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
            {saving ? <><LoaderCircle className="size-4 animate-spin" /> Menyimpan...</> : <><Save className="size-4" /> Simpan Progres</>}
          </button>
        </div>
      </div>
    </main>
  );
}
