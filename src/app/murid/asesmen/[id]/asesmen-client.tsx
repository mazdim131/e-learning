"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Maximize, ShieldAlert, Volume2 } from "lucide-react";
import { submitAssessmentAnswersAction } from "./actions";
import { logAssessmentViolationAction } from "./violation-actions";

export type QuestionRow = {
  id: string;
  question: string;
  questionType: string;
  options: string[];
  orderNo: number;
};

type ViolationType = "tab_hidden" | "window_blur" | "fullscreen_exit" | "page_leave" | "copy" | "paste" | "cut";

const VIOLATION_LABEL: Record<ViolationType, string> = {
  tab_hidden: "Membuka tab lain / meninggalkan halaman",
  window_blur: "Keluar dari halaman (window blur)",
  fullscreen_exit: "Keluar dari mode fullscreen",
  page_leave: "Mencoba keluar/menutup halaman",
  copy: "Mencoba menyalin (copy/Ctrl+C)",
  paste: "Mencoba menempel (paste/Ctrl+V)",
  cut: "Mencoba memotong (cut/Ctrl+X)",
};

function playBeep(customAudioUrl?: string) {
  if (customAudioUrl) {
    const audio = new Audio(customAudioUrl);
    void audio.play().catch(() => {
      playSynthBeep();
    });
    return;
  }
  playSynthBeep();
}

function playSynthBeep() {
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
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.stop(ctx.currentTime + 0.36);
    osc.onended = () => { void ctx.close().catch(() => {}); };
  } catch {
    // ignore
  }
}

export default function AsesmenClient({
  assessmentId,
  questions,
  initialAnswers,
  submittedAt,
  beepAudioUrl = "", // bisa dikustom lewat prop
}: {
  assessmentId: string;
  questions: QuestionRow[];
  initialAnswers: Record<string, string>;
  submittedAt: string | null;
  beepAudioUrl?: string;
}) {
  const router = useRouter();
  const [answers, setAnswers] = React.useState<Record<string, string>>(initialAnswers);
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [examMode, setExamMode] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [violationCount, setViolationCount] = React.useState(0);
  const [lastViolation, setLastViolation] = React.useState<string | null>(null);
  const lastLogRef = React.useRef<Record<string, number>>({});
  const examModeRef = React.useRef(false);

  React.useEffect(() => { examModeRef.current = examMode; }, [examMode]);

  function setAnswer(id: string, value: string) {
    setAnswers((prev) => ({ ...prev, [id]: value }));
  }

  const reportViolation = React.useCallback(async (type: ViolationType) => {
    if (!examModeRef.current) return;
    const now = Date.now();
    const last = lastLogRef.current[type] ?? 0;
    if (now - last < 1500) return; // debounce
    lastLogRef.current[type] = now;

    setViolationCount((c) => c + 1);
    setLastViolation(VIOLATION_LABEL[type]);
    playBeep(beepAudioUrl || undefined);

    void logAssessmentViolationAction({
      assessmentId,
      eventType: type,
      detail: VIOLATION_LABEL[type],
    });
  }, [assessmentId, beepAudioUrl]);

  React.useEffect(() => {
    function onVisibility() {
      if (document.visibilityState === "hidden") void reportViolation("tab_hidden");
    }
    function onBlur() {
      // blur can happen on some interactions; count as warning when exam mode active
      if (document.visibilityState !== "hidden") void reportViolation("window_blur");
    }
    function onFullscreen() {
      const fs = !!document.fullscreenElement;
      setIsFullscreen(fs);
      if (examModeRef.current && !fs) void reportViolation("fullscreen_exit");
    }
    function onBeforeUnload() {
      if (examModeRef.current) void reportViolation("page_leave");
    }
    function onCopy(e: ClipboardEvent) {
      if (!examModeRef.current) return;
      e.preventDefault();
      void reportViolation("copy");
    }
    function onPaste(e: ClipboardEvent) {
      if (!examModeRef.current) return;
      e.preventDefault();
      void reportViolation("paste");
    }
    function onCut(e: ClipboardEvent) {
      if (!examModeRef.current) return;
      e.preventDefault();
      void reportViolation("cut");
    }
    function onKeyDown(e: KeyboardEvent) {
      if (!examModeRef.current) return;
      const key = e.key.toLowerCase();
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && key === "c") { e.preventDefault(); void reportViolation("copy"); }
      if (ctrl && key === "v") { e.preventDefault(); void reportViolation("paste"); }
      if (ctrl && key === "x") { e.preventDefault(); void reportViolation("cut"); }
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    document.addEventListener("cut", onCut);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [reportViolation]);

  async function enterExamMode() {
    setExamMode(true);
    setNotice(null);
    try {
      await document.documentElement.requestFullscreen?.();
      setIsFullscreen(!!document.fullscreenElement);
    } catch {
      // fullscreen may be blocked; exam mode still active for tab/blur detection
      setIsFullscreen(false);
    }
  }

  async function exitExamMode() {
    setExamMode(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch {
      // ignore
    }
    setIsFullscreen(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await submitAssessmentAnswersAction({ assessmentId, answers });
      if (!res.ok) {
        setNotice({ type: "err", text: res.error });
        return;
      }
      setNotice({ type: "ok", text: "Jawaban berhasil disimpan." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {notice ? (
        <div className={`rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {notice.text}
        </div>
      ) : null}

      {!examMode ? (
        <div className="rounded-2xl border border-[#E7D7A8] bg-[#FFFBEF] p-4">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/15 text-[#B45309]">
                <ShieldAlert className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#92400E]">Mode Pengawasan Ujian</p>
                <p className="mt-1 text-xs leading-5 text-[#A16207]">
                  Saat aktif, sistem mendeteksi buka tab lain/meninggalkan halaman, keluar halaman (blur), dan keluar fullscreen. Pelanggaran tercatat.
                </p>
              </div>
            </div>
            <button type="button" onClick={() => void enterExamMode()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#92400E]">
              <Maximize className="size-4" /> Mulai Mode Ujian
            </button>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#A16207]">
            <Volume2 className="size-3.5" /> Bunyi beep akan berbunyi saat pelanggaran terdeteksi (bisa dikustom lewat prop <code>beepAudioUrl</code>).
          </p>
        </div>
      ) : isFullscreen ? (
        <div className="sticky top-2 z-20 flex items-center justify-between gap-3 rounded-xl border border-[#DCEFEB] bg-white/95 px-4 py-2.5 shadow-sm backdrop-blur">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E]">
              <ShieldAlert className="size-4" /> Mode ujian aktif
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${violationCount > 0 ? "bg-red-100 text-red-700" : "bg-[#F3EFE6] text-[#6B7280]"}`}>
              <AlertTriangle className="size-3.5" /> Pelanggaran: {violationCount}
            </span>
            {lastViolation ? <span className="text-[#B45309]">Terakhir: {lastViolation}</span> : null}
          </div>
          <button type="button" onClick={() => void exitExamMode()} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#E7E2D9] bg-white px-3 py-1.5 text-xs font-semibold text-[#6B7280] hover:bg-[#FAF8F4]">
            Matikan Mode
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-medium">Mode ujian aktif, tapi kamu keluar dari fullscreen.</p>
                <p className="mt-0.5 text-xs text-amber-700">Pelanggaran: {violationCount}{lastViolation ? ` · Terakhir: ${lastViolation}` : ""}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => void enterExamMode()} className="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-3 py-2 text-xs font-semibold text-white hover:bg-[#92400E]">
                <Maximize className="size-3.5" /> Kembali Fullscreen
              </button>
              <button type="button" onClick={() => void exitExamMode()} className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-50">
                Matikan
              </button>
            </div>
          </div>
        </div>
      )}

      {submittedAt ? (
        <div className="rounded-xl border border-[#DCEFEB] bg-[#F6FBFA] px-4 py-3 text-sm text-[#0F766E] flex items-center gap-2">
          <CheckCircle2 className="size-4" /> Jawaban sudah pernah dikirim. Kamu bisa memperbarui lalu simpan lagi.
        </div>
      ) : null}

      <div className="rounded-2xl border border-[#E5DCD3] bg-white p-5 shadow-sm space-y-5">
        {questions.length === 0 ? (
          <p className="text-sm text-[#737A80]">Belum ada pertanyaan untuk assessment ini.</p>
        ) : (
          questions.map((q, idx) => (
            <div key={q.id} className="border-b border-[#EFEAE2] pb-5 last:border-b-0 last:pb-0">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-[#EAF8EF] text-[11px] font-bold text-[#0F766E]">
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#202938] whitespace-pre-wrap">{q.question}</p>

                  {q.questionType === "multiple_choice" && q.options.length > 0 ? (
                    <div className="mt-3 space-y-2">
                      {q.options.map((opt, i) => {
                        const value = opt;
                        const checked = (answers[q.id] ?? "") === value;
                        return (
                          <label key={i} className={`flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm ${checked ? "border-[#0F766E] bg-[#F3FAF8] text-[#1F2937]" : "border-[#E7E2D9] bg-[#FAF8F4] text-[#4B5563]"}`}>
                            <input type="radio" name={`q-${q.id}`} value={value} checked={checked} onChange={() => setAnswer(q.id, value)} className="mt-0.5" />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : q.questionType === "true_false" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Benar", "Salah"].map((opt) => {
                        const checked = (answers[q.id] ?? "") === opt;
                        return (
                          <label key={opt} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm ${checked ? "border-[#0F766E] bg-[#F3FAF8] text-[#1F2937]" : "border-[#E7E2D9] bg-[#FAF8F4] text-[#4B5563]"}`}>
                            <input type="radio" name={`q-${q.id}`} value={opt} checked={checked} onChange={() => setAnswer(q.id, opt)} />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  ) : (
                    <textarea
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswer(q.id, e.target.value)}
                      rows={4}
                      placeholder="Tulis jawabanmu..."
                      className="mt-3 w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]"
                    />
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {questions.length > 0 ? (
        <div className="flex justify-end">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-60">
            {busy ? "Menyimpan..." : "Simpan Jawaban"}
          </button>
        </div>
      ) : null}
    </form>
  );
}
