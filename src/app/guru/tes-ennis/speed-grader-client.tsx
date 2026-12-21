"use client";

import * as React from "react";
import { useTransition } from "react";
import { CheckCircle2, LoaderCircle, Search, TriangleAlert } from "lucide-react";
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
      <div>
        <p className="text-sm font-medium text-[#0F766E]">Penilaian</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1F2937]">Tes Ennis — Mode SpeedGrader</h1>
        <p className="mt-1 text-sm text-[#6B7280]">
          Koreksi jawaban Pretest & Posttest berdampingan, beri skor per indikator, dan lihat N-Gain (Hake) otomatis.
          {initialData.moduleTitle ? <span className="text-[#4B5563]"> Modul: <span className="font-medium">{initialData.moduleTitle}</span></span> : null}
        </p>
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
                    return (
                      <div key={ind.id} className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex size-6 items-center justify-center rounded-full bg-[#F0FDFA] text-[11px] font-bold text-[#0F766E]">{idx + 1}</span>
                              <h3 className="text-sm font-semibold text-[#1F2937]">{ind.name}</h3>
                              {ind.taxonomy ? <span className="rounded-full bg-[#F3EFE6] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">{ind.taxonomy}</span> : null}
                            </div>
                            <p className="mt-1 text-xs text-[#8A9490]">Skor indikator: 0–{ind.maxScore}</p>
                          </div>
                          <div className="text-xs text-[#6B7280]">
                            Pre: <span className="font-semibold text-[#1F2937]">{s.pretest ?? "—"}</span> · Post: <span className="font-semibold text-[#1F2937]">{s.posttest ?? "—"}</span>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-4 lg:grid-cols-2">
                          <div className="rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] p-4">
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">Jawaban / Skor Pretest</p>
                              <span className="text-[11px] text-[#8A9490]">Pilih skor</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {Array.from({ length: ind.maxScore + 1 }, (_, n) => n).map((n) => (
                                <button key={n} type="button" className={pillClass(s.pretest === n)} onClick={() => setIndicatorScore(selected.id, ind.id, "pretest", n, ind.maxScore)} aria-pressed={s.pretest === n}>
                                  {n}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-xl border border-[#DCEFEB] bg-[#F6FBFA] p-4">
                            <div className="mb-3 flex items-center justify-between gap-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-[#0F766E]">Jawaban / Skor Posttest</p>
                              <span className="text-[11px] text-[#8A9490]">Pilih skor</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {Array.from({ length: ind.maxScore + 1 }, (_, n) => n).map((n) => (
                                <button key={n} type="button" className={pillClass(s.posttest === n)} onClick={() => setIndicatorScore(selected.id, ind.id, "posttest", n, ind.maxScore)} aria-pressed={s.posttest === n}>
                                  {n}
                                </button>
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
