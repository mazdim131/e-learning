"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Eye, PauseCircle, PlayCircle, Save, ShieldCheck, AlertTriangle, LoaderCircle, Maximize2 } from "lucide-react";
import { getLkpdById, LKPD_SCREENS, type Checkpoint, type LkpdMeta, type LkpdScreen } from "@/lib/content/lkpd";
import dynamic from "next/dynamic";
import GroupProductsTable, { makeGroupId, parseProductsFromAnswers } from "@/components/lkpd/group-products-table";
import GroupAdditivesTable from "@/components/lkpd/group-additives-table";
import Lkpd1Screen2Organize from "@/components/lkpd/lkpd1-screen2-organize";
import { parseAdditives, validateGroupProducts } from "@/lib/lkpd/parse-additives";
import { validateAdditivesForProducts } from "@/lib/lkpd/additives";
import { markLkpdCompletedAction } from "@/app/murid/presence-actions";

function sendPresence(payload: Record<string, unknown>) {
  void fetch("/api/murid/presence", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}
const Bottle3D = dynamic(() => import("@/components/murid/bottle-3d").then(m => m.Bottle3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 text-sm text-[#6B7280]">Memuat model 3D...</div> });
const TurmericTest3D = dynamic(() => import("@/components/murid/turmeric-test-3d").then(m => m.TurmericTest3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 text-sm text-[#6B7280]">Memuat simulasi 3D...</div> });
const VapeAerosol3D = dynamic(() => import("@/components/murid/vape-aerosol-3d").then(m => m.VapeAerosol3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 text-sm text-[#6B7280]">Memuat objek 3D...</div> });
const DecisionBalance3D = dynamic(() => import("@/components/murid/decision-balance-3d").then(m => m.DecisionBalance3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-4 text-sm text-[#6B7280]">Memuat neraca 3D...</div> });

type Props = {
  user: { id: string; name: string };
  kelas?: string;
  kelompok?: string;
  classId?: string;
  lkpdId: string;
  meta: LkpdMeta;
  content?: any;
  screens?: LkpdScreen[];
  contentVersion?: number;
};

type Answers = Record<string, string>;
type SaveState = { answers: Answers; screen: number; version: number; savedAt: string; consent: boolean; reflection: { fokus: string; gangguan: string; note: string }; versionLkpd?: number };

const SCREEN_HEADERS: { kicker: string; title: string }[] = [
  { kicker: "Layar 0 dari 5 · Persiapan", title: "Yuk Kita Mulai" },
  { kicker: "Layar 1 dari 5 · Masalah", title: "Kasus Pemantik: Minuman Biru Raka" },
  { kicker: "Layar 2 dari 5 · Rencana", title: "Pembagian Peran Anggota & Pencatatan Komposisi Produk Kelompok" },
  { kicker: "Layar 3 dari 5 · Selidiki", title: "Tabel 1 Klasifikasi Zat Aditif & Grafik Batang Otomatis" },
  { kicker: "Layar 4 dari 5 · Sajikan", title: "Olah Hasil & Analisis" },
  { kicker: "Layar 5 dari 5 · Evaluasi", title: "Evaluasi & Refleksi" },
];

function keyOf(userId: string, lkpdId: string) {
  return `eduguru_lkpd_${userId}_${lkpdId}`;
}

function nowIso() { return new Date().toISOString(); }

function formatDur(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, "0")}d`;
}

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function isRecentInternalNav() {
  try {
    const t = Number(sessionStorage.getItem("eduguru_internal_nav") || "0");
    return t > 0 && Date.now() - t < 2500;
  } catch {
    return false;
  }
}

function markInternalNav() {
  try { sessionStorage.setItem("eduguru_internal_nav", String(Date.now())); } catch { }
}

async function requestFullscreenSafe() {
  if (typeof document === "undefined") return;
  if (document.fullscreenElement) return;
  try { await document.documentElement.requestFullscreen(); } catch { /* ignored */ }
}

export default function LkpdPlayer({ user, kelas = "", kelompok = "", classId = "", lkpdId, meta, content: contentProp, screens: screensProp, contentVersion }: Props) {
  const storageKey = keyOf(user.id, lkpdId);
  const SCREENS = (screensProp && screensProp.length > 0 ? screensProp : LKPD_SCREENS) as LkpdScreen[];
  const [screen, setScreen] = React.useState(0);
  const [answers, setAnswers] = React.useState<Answers>({});
  const [consent, setConsent] = React.useState(false);
  const [checkpointOk, setCheckpointOk] = React.useState<Record<string, boolean>>({});
  const [checkpointMsg, setCheckpointMsg] = React.useState<Record<string, string>>({});
  const [saveStatus, setSaveStatus] = React.useState<"idle" | "saving" | "saved">("idle");
  const [savedAt, setSavedAt] = React.useState<string | null>(null);
  const [version, setVersion] = React.useState(1);
  // focus tracking
  const [awayCount, setAwayCount] = React.useState(0);
  const [awayTotalSec, setAwayTotalSec] = React.useState(0);
  const [awayStart, setAwayStart] = React.useState<number | null>(null);
  const [returnMsg, setReturnMsg] = React.useState<string | null>(null);
  const [idleCount, setIdleCount] = React.useState(0);
  const [idleMsg, setIdleMsg] = React.useState<string | null>(null);
  const [ctrlWarn, setCtrlWarn] = React.useState<string | null>(null);
  const [lastActivity, setLastActivity] = React.useState<number>(Date.now());
  const [practicumPause, setPracticumPause] = React.useState(false);
  const [timerSec, setTimerSec] = React.useState((SCREENS[0].durationMin ?? 3) * 60);
  const [reflection, setReflection] = React.useState({ fokus: "", gangguan: "", note: "" });
  const practicumPauseRef = React.useRef(false);
  practicumPauseRef.current = practicumPause;
  const screenRef = React.useRef(screen);
  screenRef.current = screen;

  const content = (contentProp ?? getLkpdById(lkpdId)) as any;
  const lastCtrlAt = React.useRef(0);
  const lastWarnAt = React.useRef(0);
  const latestRef = React.useRef<SaveState | null>(null);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const fullscreenEnforcedRef = React.useRef(false);
  const [violationPopup, setViolationPopup] = React.useState<{ title: string; message: string; tone: "warn" | "danger" } | null>(null);

  const playAlarm = React.useCallback(() => {
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") { void ctx.resume().catch(() => {}); }
      const now = ctx.currentTime;
      const master = ctx.createGain();
      master.connect(ctx.destination);
      master.gain.setValueAtTime(0.0001, now);
      master.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
      master.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      // two short alarm beeps
      [0, 0.18].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(i === 0 ? 880 : 740, now + offset);
        g.gain.setValueAtTime(0.0001, now + offset);
        g.gain.exponentialRampToValueAtTime(1, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.14);
        osc.connect(g);
        g.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
    } catch { /* audio unavailable */ }
  }, []);
  const playAlarmRef = React.useRef(playAlarm);
  playAlarmRef.current = playAlarm;

  const showViolation = React.useCallback((title: string, message: string, tone: "warn" | "danger" = "danger") => {
    const now = Date.now();
    // small debounce to avoid double-fire (e.g. blur + visibilitychange)
    if (now - lastWarnAt.current < 800) return;
    lastWarnAt.current = now;
    playAlarm();
    setViolationPopup({ title, message, tone });
  }, [playAlarm]);
  const showViolationRef = React.useRef(showViolation);
  showViolationRef.current = showViolation;

  // load
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SaveState;
      if (parsed && typeof parsed === "object") {
        const nextScreen = Math.min(5, Math.max(0, parsed.screen ?? 0));
        setAnswers(parsed.answers ?? {});
        setScreen(nextScreen);
        setTimerSec((SCREENS[nextScreen].durationMin ?? 5) * 60);
        setVersion((parsed.version ?? 1) + 0);
        setSavedAt(parsed.savedAt ?? null);
        setConsent(!!parsed.consent);
        if (parsed.reflection) setReflection(parsed.reflection);
        if (nextScreen > 0) {
          fullscreenEnforcedRef.current = true;
          if (typeof document !== "undefined" && !document.fullscreenElement) {
            playAlarmRef.current();
            setViolationPopup({
              title: "Mode Fullscreen Diperlukan",
              message: "Saat mengerjakan LKPD kamu harus dalam mode fullscreen. Klik \"Saya Mengerti\" untuk masuk fullscreen.",
              tone: "warn",
            });
          }
        }
      }
    } catch { }
  }, [storageKey]);

  const persist = React.useCallback((next?: Partial<SaveState>) => {
    setSaveStatus("saving");
    const payload: SaveState = {
      answers,
      screen,
      version: version + 1,
      savedAt: nowIso(),
      consent,
      reflection,
      versionLkpd: contentVersion ?? 0,
      ...next,
    };
    const merged: SaveState = { ...payload, ...(next ?? {}) } as SaveState;
    merged.version = version + 1;
    merged.savedAt = nowIso();
    if (merged.versionLkpd === undefined) merged.versionLkpd = contentVersion ?? 0;
    try { localStorage.setItem(storageKey, JSON.stringify(merged)); } catch { }
    latestRef.current = merged;
    setVersion(v => v + 1);
    setSavedAt(merged.savedAt);
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus("idle"), 1200);
  }, [answers, screen, version, consent, reflection, storageKey, contentVersion]);

  // keep latest snapshot for unmount save
  React.useEffect(() => {
    latestRef.current = { answers, screen, version, savedAt: savedAt ?? nowIso(), consent, reflection };
  }, [answers, screen, version, savedAt, consent, reflection]);

  React.useEffect(() => {
    return () => {
      try {
        const snap = latestRef.current;
        if (snap) localStorage.setItem(storageKey, JSON.stringify({ ...snap, savedAt: nowIso(), version: (snap.version ?? 1) + 1 }));
      } catch { }
    };
  }, [storageKey]);

  // autosave 30s
  React.useEffect(() => {
    const t = setInterval(() => { persist(); }, 30000);
    return () => clearInterval(t);
  }, [persist]);

  // timer per screen (countdown)
  React.useEffect(() => {
    const t = setInterval(() => setTimerSec(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, []);

  // visibility/blur tracking (ignore internal nav like Kartu Info)
  const awayStartRef = React.useRef<number | null>(null);
  React.useEffect(() => {
    const report = (payload: { status: "aktif" | "idle" | "keluar_halaman" | "keluar_fullscreen" | "praktikum" | "tidak_ada_respon"; isFocused: boolean; isIdle?: boolean; isAway?: boolean; isFullscreenExit?: boolean; isPracticum?: boolean; awaySecondsDelta?: number; awayCountDelta?: number }) => {
      sendPresence({ lkpdId, screen: screenRef.current, ...payload });
    };
    const onHide = () => {
      if (isRecentInternalNav()) return;
      if (practicumPauseRef.current) {
        // praktikum: keluar halaman wajar tidak dihitung
        report({ status: "praktikum", isFocused: false, isIdle: false, isAway: false, isPracticum: true, isFullscreenExit: false });
        return;
      }
      if (awayStartRef.current !== null) {
        // sudah tercatat sebagai episode keluar; cukup update status
        report({ status: "keluar_halaman", isFocused: false, isIdle: false, isAway: true, isPracticum: false, isFullscreenExit: false });
        return;
      }
      awayStartRef.current = Date.now();
      setAwayStart(awayStartRef.current);
      setAwayCount((c) => c + 1);
      report({ status: "keluar_halaman", isFocused: false, isIdle: false, isAway: true, isPracticum: false, isFullscreenExit: false, awayCountDelta: 1 });
    };
    const onShow = () => {
      if (isRecentInternalNav()) { awayStartRef.current = null; setAwayStart(null); return; }
      const start = awayStartRef.current;
      if (start) {
        awayStartRef.current = null;
        setAwayStart(null);
        const dur = Math.max(1, Math.round((Date.now() - start) / 1000));
        if (!practicumPauseRef.current) {
          setAwayTotalSec((t) => t + dur);
          const msg = `Kamu meninggalkan halaman selama ${formatDur(dur)}. Jangan pindah tab/aplikasi saat mengerjakan LKPD.`;
          setReturnMsg(msg);
          showViolationRef.current("Peringatan: Meninggalkan Halaman", msg, "warn");
          report({ status: "aktif", isFocused: true, isIdle: false, isAway: false, isPracticum: false, isFullscreenExit: false, awaySecondsDelta: dur });
        } else {
          report({ status: "praktikum", isFocused: true, isIdle: false, isAway: false, isPracticum: true, isFullscreenExit: false });
        }
      } else {
        report({ status: practicumPauseRef.current ? "praktikum" : "aktif", isFocused: true, isIdle: false, isAway: false, isPracticum: practicumPauseRef.current, isFullscreenExit: false });
      }
    };
    const onVis = () => { if (document.hidden) onHide(); else onShow(); };
    const onBlur = () => { if (!document.hidden) onHide(); };
    const onFocus = () => { if (!document.hidden) onShow(); };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [screen]);

  // idle detection
  React.useEffect(() => {
    const mark = () => { setLastActivity(Date.now()); setIdleMsg(null); };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach(e => window.addEventListener(e, mark));
    const t = setInterval(() => {
      if (practicumPause) return;
      const idleMs = Date.now() - lastActivity;
      const limit = (lkpdId === "lkpd-2" && screen === 3) ? 3 * 60 * 1000 : 2 * 60 * 1000;
      if (idleMs >= limit) {
        const msg = `Kamu tidak aktif cukup lama. Yuk lanjutkan mengerjakan LKPD — langkah saat ini: ${SCREENS[screen].title}.`;
        setIdleMsg(msg);
        setIdleCount(c => c + 1);
        setLastActivity(Date.now());
        showViolationRef.current("Peringatan: Tidak Aktif (Idle)", msg, "warn");
        sendPresence({ lkpdId, screen: screenRef.current, status: "idle", isFocused: false, isIdle: true, isAway: false, isPracticum: false, isFullscreenExit: false });
      }
    }, 10000);
    return () => { events.forEach(e => window.removeEventListener(e, mark)); clearInterval(t); };
  }, [lastActivity, practicumPause, lkpdId, screen]);

  // Enforce fullscreen during LKPD work (after "Yuk Kita Mulai")
  React.useEffect(() => {
    const onFsChange = () => {
      if (!fullscreenEnforcedRef.current) return;
      if (document.fullscreenElement) return;
      if (document.hidden) return;
      showViolationRef.current("Peringatan: Fullscreen Keluar", "Mode fullscreen wajib saat mengerjakan LKPD. Sistem akan mengembalikan ke fullscreen.", "warn");
      sendPresence({ lkpdId, screen: screenRef.current, status: "keluar_fullscreen", isFocused: false, isIdle: false, isAway: false, isPracticum: practicumPauseRef.current, isFullscreenExit: true });
      // Coba otomatis kembali fullscreen; jika diblokir browser, tombol "Saya Mengerti" akan memicu fullscreen.
      void requestFullscreenSafe();
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Presence heartbeat (untuk monitoring guru)
  React.useEffect(() => {
    const send = () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const status = practicumPauseRef.current ? "praktikum" : "aktif";
      sendPresence({
        lkpdId,
        screen: screenRef.current,
        status,
        isFocused: true,
        isIdle: false,
        isAway: false,
        isFullscreenExit: false,
        isPracticum: practicumPauseRef.current,
      });
    };
    const initial = window.setTimeout(send, 0);
    const t = window.setInterval(send, 20000);
    return () => { window.clearTimeout(initial); window.clearInterval(t); };
  }, [lkpdId, screen, practicumPause]);

  // Block copy/paste/cut/select-all shortcuts during LKPD work
  React.useEffect(() => {
    const blocked = new Set(["a", "c", "v", "x"]);
    const labelOf = (key: string) =>
      key === "a" ? "Ctrl+A (Select All)" : key === "c" ? "Ctrl+C (Copy)" : key === "v" ? "Ctrl+V (Paste)" : "Ctrl+X (Cut)";

    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (!blocked.has(key)) return;
      e.preventDefault();
      const label = labelOf(key);
      setCtrlWarn(`Shortcut ${label} terdeteksi dan diblokir.`);
      window.setTimeout(() => setCtrlWarn(null), 2600);
      showViolationRef.current("Pelanggaran: Shortcut Diblokir", `${label} tidak diizinkan saat mengerjakan LKPD. Kerjakan secara mandiri.`, "danger");
    };

    const onCopy = (e: ClipboardEvent) => { e.preventDefault(); showViolationRef.current("Pelanggaran: Copy Diblokir", "Menyalin (copy) tidak diizinkan saat mengerjakan LKPD.", "danger"); };
    const onCut = (e: ClipboardEvent) => { e.preventDefault(); showViolationRef.current("Pelanggaran: Cut Diblokir", "Memotong (cut) tidak diizinkan saat mengerjakan LKPD.", "danger"); };
    const onPaste = (e: ClipboardEvent) => { e.preventDefault(); showViolationRef.current("Pelanggaran: Paste Diblokir", "Menempel (paste) tidak diizinkan saat mengerjakan LKPD.", "danger"); };
    const onContextMenu = (e: MouseEvent) => { e.preventDefault(); showViolationRef.current("Pelanggaran: Klik Kanan Diblokir", "Klik kanan/menu konteks dinonaktifkan saat mengerjakan LKPD.", "warn"); };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContextMenu);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContextMenu);
    };
  }, []);

  function setAns(key: string, value: string) {
    setAnswers(a => ({ ...a, [key]: value }));
  }

  function checkCheckpoint(cp: Checkpoint) {
    const val = (answers[cp.id] ?? "").trim().toLowerCase();
    const ok = val === cp.answer.toLowerCase();
    setCheckpointOk(p => ({ ...p, [cp.id]: ok }));
    setCheckpointMsg(p => ({ ...p, [cp.id]: ok ? "Benar. Kamu bisa lanjut." : cp.feedbackWrong }));
  }

  const current = SCREENS[screen];

  function canNext() {
    if (screen === 0) return consent;
    if (screen === 1) {
      const cp = (content as any)?.checkpoint1 as Checkpoint | undefined;
      const dugaanCount = (content as any)?.dugaanAwal?.length ?? 3;
      const filled = [0, 1, 2].slice(0, dugaanCount).every((i) => {
        const t = answers[`dugaan_${i}`] ?? "";
        if (lkpdId === "lkpd-1") return wordCount(t) >= 10;
        return t.trim().length > 0;
      });
      return filled && (!cp || checkpointOk[cp.id]);
    }
    if (screen === 2) {
      if (lkpdId === "lkpd-1") {
        const products = parseProductsFromAnswers(answers.group_products);
        const productsOk = validateGroupProducts(products).ok;
        const rumusanOk = answers.__l1s2_rumusan_ok === "1" || wordCount(answers.rumusan || "") >= 8;
        return productsOk && rumusanOk;
      }
      return true;
    }
    if (screen === 3) {
      const cp = (content as any)?.checkpoint2 as Checkpoint | undefined;
      const cpOk = !cp || checkpointOk[cp.id];
      if (lkpdId === "lkpd-1") {
        const products = parseProductsFromAnswers(answers.group_products);
        const additivesOk = answers.group_additives_valid === "1" && products.length > 0;
        const analisisItems = ((content as any)?.analisis || []) as any[];
        const analisisOk = analisisItems.every((item: any, i: number) => {
          const q = typeof item === "string" ? item : item?.q;
          if (!q) return true;
          const jawaban = (answers[`analisis_${i}`] || "").trim();
          if (!jawaban) return false;
          if (typeof item === "string") return true;
          const minWords = item?.minWords ?? 10;
          const wc = wordCount(jawaban);
          const hasKarena = /\bkarena\b/i.test(jawaban);
          const needKarena = !!item?.requireKarena;
          return wc >= minWords && (!needKarena || hasKarena);
        });
        return cpOk && additivesOk && analisisOk;
      }
      return cpOk;
    }
    return true;
  }

  async function goNext() {
    if (!canNext()) return;
    if (screen === 0) {
      // tombol "Yuk Kita Mulai" di Layar 0 = user gesture untuk fullscreen
      fullscreenEnforcedRef.current = true;
      await requestFullscreenSafe();
    }
    const next = Math.min(5, screen + 1);
    persist({ screen: next });
    setScreen(next);
    setTimerSec((SCREENS[next].durationMin ?? 5) * 60);
    setReturnMsg(null);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function goPrev() {
    const prev = Math.max(0, screen - 1);
    persist({ screen: prev });
    setScreen(prev);
    setTimerSec((SCREENS[prev].durationMin ?? 5) * 60);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!content) {
    return <main className="min-h-dvh bg-[#FAF8F4] p-6"><p>LKPD tidak ditemukan.</p></main>;
  }

  const warn2Min = timerSec > 0 && timerSec <= 120;
  const isLkpd1Screen1Locked = false;

  return (
    <main className={isLkpd1Screen1Locked ? "bg-[#FAF8F4] lg:h-[calc(100dvh-72px)] lg:overflow-hidden" : "min-h-dvh bg-[#FAF8F4]"}>
      <div className={isLkpd1Screen1Locked ? "mx-auto flex h-full max-w-6xl flex-col px-4 py-3 sm:px-6 lg:py-4" : "mx-auto max-w-5xl px-4 py-5 sm:px-6"}>
        {/* top bar + progress (sticky) */}
        <div className={`sticky top-[60px] z-30 sm:top-[64px] ${isLkpd1Screen1Locked ? "shrink-0" : ""}`}>
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E7E2D9] bg-white/95 p-4 shadow-sm backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {/* <Link href={`/murid/lkpd/${lkpdId}`} onClick={markInternalNav} className="inline-flex items-center gap-1 text-sm text-[#6B7280] hover:text-[#0F766E]"><ArrowLeft className="size-4" /> Area LKPD</Link> */}
                {/* <span className="text-[#D1D5DB]">/</span> */}
                <span className="text-sm font-medium text-[#1F2937]">LKPD {meta.order} — {meta.title}</span>
              </div>
              <p className="mt-1 text-xs text-[#737A80]">{user.name}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${warn2Min ? "bg-amber-100 text-amber-800" : "bg-[#F3EFE6] text-[#6B7280]"}`}>
                <Clock className="size-3.5" /> {Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, "0")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-semibold text-[#0F766E]">
                {saveStatus === "saving" ? <LoaderCircle className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {saveStatus === "saving" ? "Menyimpan..." : savedAt ? "Tersimpan" : "Siap"}
              </span>
              {/* <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2.5 py-1 text-[11px] font-semibold text-[#316DE1]">
                <Eye className="size-3.5" /> Keluar tab: {awayCount}x
              </span> */}
            </div>
          </div>

          {/* notices */}
          {/* {returnMsg ? (
            <div className={`mt-3 rounded-xl border border-amber-200 bg-[#FFFBEB] px-4 py-3 text-sm text-amber-800 ${isLkpd1Screen1Locked ? "shrink-0" : ""}`}>
              <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" /><div><p className="font-medium">Kembali ke halaman</p><p>{returnMsg}</p></div></div>
            </div>
          ) : null}
          {idleMsg ? (
            <div className={`mt-3 rounded-xl border border-amber-200 bg-[#FFFBEB] px-4 py-3 text-sm text-amber-800 ${isLkpd1Screen1Locked ? "shrink-0" : ""}`}>{idleMsg}</div>
          ) : null}
          {ctrlWarn ? (
            <div className={`mt-3 rounded-xl border border-amber-200 bg-[#FFFBEB] px-4 py-3 text-sm text-amber-800 ${isLkpd1Screen1Locked ? "shrink-0" : ""}`}>
              <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" /><p>{ctrlWarn}</p></div>
            </div>
          ) : null} */}

          {/* progress */}
          <div className={`mt-[10px] flex gap-2 overflow-x-auto rounded-xl bg-[#FAF8F4]/95 px-1 py-2 backdrop-blur ${isLkpd1Screen1Locked ? "shrink-0" : ""}`}>
            {SCREENS.map((s, i) => (
              <button key={s.id} onClick={() => { if (i <= screen) { persist({ screen: i }); setScreen(i); setTimerSec((SCREENS[i].durationMin ?? 5) * 60); if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" }); } }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border ${i === screen ? "bg-[#0F766E] text-white border-[#0F766E]" : i < screen ? "bg-[#ECFDF5] text-[#0F766E] border-[#CFE8D8]" : "bg-white text-[#6B7280] border-[#E7E2D9]"}`}>
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* screen content */}
        <div className={isLkpd1Screen1Locked ? "mt-3 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[#E7E2D9] bg-white p-4 sm:p-5" : "mt-4 rounded-2xl border border-[#E7E2D9] bg-white p-5 sm:p-6"}>
          <div className={isLkpd1Screen1Locked ? "shrink-0" : ""}>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#0F766E] uppercase">
              {SCREEN_HEADERS[screen]?.kicker ?? `Layar ${screen} dari 5`}
            </p>
            <h2 className={`mt-2 font-semibold text-[#1F2937] ${isLkpd1Screen1Locked ? "text-lg sm:text-xl" : "text-xl"}`}>
              {SCREEN_HEADERS[screen]?.title ?? `Layar ${screen}`}
            </h2>
          </div>

          <div className={isLkpd1Screen1Locked ? "mt-3 min-h-0 flex-1 overflow-hidden" : ""}>
            {screen === 0 && <Screen0 user={user} kelas={kelas} kelompok={kelompok} onStartFullscreen={requestFullscreenSafe} consent={consent} setConsent={setConsent} />}
            {screen === 1 && <Screen1 content={content} lkpdId={lkpdId} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} compact={isLkpd1Screen1Locked} />}
            {screen === 2 && <Screen2 content={content} lkpdId={lkpdId} answers={answers} setAns={setAns} classId={classId} kelompok={kelompok} userName={user.name} />}
            {screen === 3 && <Screen3 content={content} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} practicumPause={practicumPause} setPracticumPause={setPracticumPause} lkpdId={lkpdId} classId={classId} kelompok={kelompok} userName={user.name} />}
            {screen === 4 && <Screen4 content={content} answers={answers} setAns={setAns} />}
            {screen === 5 && <Screen5 content={content} answers={answers} setAns={setAns} reflection={reflection} setReflection={setReflection} awayCount={awayCount} awayTotalSec={awayTotalSec} idleCount={idleCount} />}
          </div>

          <div className={`mt-4 flex items-center justify-between gap-3 border-t border-[#EFEAE2] pt-4 ${isLkpd1Screen1Locked ? "shrink-0" : "mt-8"}`}>
            <button onClick={goPrev} disabled={screen === 0} className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2D9] px-4 py-2 text-sm text-[#374151] disabled:opacity-40"><ArrowLeft className="size-4" /> Sebelumnya</button>
            <div className="text-xs text-[#8A9490]">{screen === 0 ? "Siap mulai?" : "Simpan otomatis aktif"}</div>
            {screen < 5 ? (
              <button onClick={goNext} disabled={!canNext()} className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
                {screen === 0 ? "Yuk Kita Mulai" : "Lanjut"} <ArrowRight className="size-4" />
              </button>
            ) : (
              <button onClick={() => { persist(); void markLkpdCompletedAction(lkpdId).catch(() => {}); alert("Refleksi tersimpan. Terima kasih!"); }} className="inline-flex items-center gap-2 rounded-xl bg-[#1F994D] px-4 py-2 text-sm font-semibold text-white"><CheckCircle2 className="size-4" /> Selesai</button>
            )}
          </div>
          {!canNext() && screen !== 5 ? <p className={`mt-2 text-right text-xs text-amber-700 ${isLkpd1Screen1Locked ? "shrink-0" : ""}`}>Lengkapi isian wajib / checkpoint untuk melanjutkan.</p> : null}
        </div>
      </div>

      {violationPopup ? (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Peringatan fokus">
          <div className={`w-full max-w-md rounded-2xl border ${violationPopup.tone === "danger" ? "border-red-200" : "border-amber-200"} bg-white p-5 shadow-2xl`}>
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 rounded-full p-2 ${violationPopup.tone === "danger" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}>
                <AlertTriangle className="size-5" />
              </div>
              <div className="min-w-0">
                <p className={`text-base font-semibold ${violationPopup.tone === "danger" ? "text-red-700" : "text-amber-800"}`}>{violationPopup.title}</p>
                <p className="mt-1 text-sm text-[#374151]">{violationPopup.message}</p>
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setViolationPopup(null);
                  if (fullscreenEnforcedRef.current && !document.fullscreenElement) {
                    void requestFullscreenSafe();
                  }
                }}
                className="rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) { return <label className="mb-1.5 block text-sm font-medium text-[#1F2937]">{children}</label>; }
function TextArea({ value, onChange, placeholder, rows = 3, className = "" }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number; className?: string }) {
  return <textarea value={value} onChange={e => onChange(e.target.value)} rows={rows} placeholder={placeholder} className={`w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] ${className}`} />;
}
function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]" />;
}

function WordCounter({ text, min }: { text: string; min: number }) {
  const n = wordCount(text);
  const ok = n >= min;
  return (
    <div className={`mt-1.5 text-[11px] font-medium ${ok ? "text-[#0F766E]" : "text-[#D97706]"}`}>
      {ok ? `✓ ${n}/${min} kata` : `${n}/${min} kata`}
    </div>
  );
}

function Screen0({
  user,
  kelas,
  kelompok,
  onStartFullscreen,
  consent,
  setConsent,
}: {
  user: { name: string };
  kelas: string;
  kelompok: string;
  onStartFullscreen: () => Promise<void>;
  consent: boolean;
  setConsent: (v: boolean) => void;
}) {
  return <div className="mt-5 space-y-5">
    <div className="flex flex-wrap gap-x-10 gap-y-2">
      <p className="mt-2 text-sm text-[#5F6B68]">Nama: <span className="font-medium text-[#1F2937]">{user.name || "-"}</span></p>
      <p className="mt-2 text-sm text-[#5F6B68]">Kelas: <span className="font-medium text-[#1F2937]">{kelas || "-"}</span></p>
      <p className="mt-2 text-sm text-[#5F6B68]">Kelompok: <span className="font-medium text-[#1F2937]">{kelompok || "-"}</span></p>
      <p className="mt-2 text-sm text-[#5F6B68]">Waktu: <span className="font-medium text-[#1F2937]">3.00</span></p>
    </div>

    <div className="rounded-xl border border-[#DCEAE6] bg-white p-4">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 text-[#0F766E]" /><div><p className="text-sm font-medium text-[#1F2937]">Kesepakatan Fokus (wajib)</p><p className="mt-1 text-sm text-[#5F6B68]">Aku siap belajar dalam Mode Fokus. Satu layar satu tugas. Kalau butuh informasi, aku membuka Kartu Info, bukan tab lain.</p>
        <label className="mt-3 flex items-start gap-2 text-sm text-[#1F2937]"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-1" /> <span>Saya memahami dan menyetujui aturan fokus belajar ini.</span></label>
      </div></div>
    </div>
    {/* <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#92400E]">Mode layar penuh (diwajibkan)</p>
          <p className="mt-1 text-sm text-[#B45309]">Aktifkan fullscreen agar kamu lebih fokus saat mengerjakan LKPD.</p>
        </div>
        <button type="button" onClick={onStartFullscreen} className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#D97706]">
          <Maximize2 className="size-4" /> Aktifkan Fullscreen
        </button>
      </div>
    </div> */}
  </div>;
}

function CheckpointBox({ cp, answers, setAns, checkCheckpoint, checkpointOk, checkpointMsg, compact }: { cp: Checkpoint; answers: Answers; setAns: (k: string, v: string) => void; checkCheckpoint: (cp: Checkpoint) => void; checkpointOk: Record<string, boolean>; checkpointMsg: Record<string, string>; compact?: boolean }) {
  const val = answers[cp.id] ?? "";
  return <div className={`rounded-xl border border-[#F0D9A8] bg-[#FFF9ED] ${compact ? "p-3" : "mt-6 p-4"}`}>
    <p className="text-sm font-semibold text-[#92400E]">Checkpoint Fokus 1</p>
    <p className="mt-1 text-sm text-[#78350F]">{cp.prompt}</p>
    <div className={`mt-3 ${compact ? "grid gap-2 sm:grid-cols-2" : "space-y-2"}`}>{cp.options.map(o => (
      <label key={o.key} className="flex items-start gap-2 text-sm text-[#1F2937]"><input type="radio" name={cp.id} checked={val === o.key} onChange={() => setAns(cp.id, o.key)} className="mt-1" /> <span><span className="font-medium uppercase">{o.key}.</span> {o.text}</span></label>
    ))}</div>
    <button onClick={() => checkCheckpoint(cp)} className="mt-3 rounded-lg bg-[#D97706] px-3 py-1.5 text-xs font-semibold text-white">Cek Jawaban</button>
    {checkpointMsg[cp.id] ? <p className={`mt-2 text-sm ${checkpointOk[cp.id] ? "text-green-700" : "text-red-700"}`}>{checkpointMsg[cp.id]}</p> : null}
  </div>;
}

function ZoomableImage({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [open, setOpen] = React.useState(false);
  const [broken, setBroken] = React.useState(false);
  return <>
    <button type="button" onClick={() => !broken && setOpen(true)} className={`group relative block w-full overflow-hidden rounded-xl border border-[#E7E2D9] bg-white ${className ?? ""}`}>
      {!broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="h-full w-full object-contain bg-[#FAF8F4]" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        <div className="flex h-full min-h-[180px] w-full flex-col items-center justify-center gap-2 bg-[#FAF8F4] p-4 text-center">
          <div className="rounded-full bg-[#EDF8F3] px-3 py-1 text-[11px] font-medium text-[#0F766E]">Gambar komposisi asli</div>
          <p className="text-sm font-medium text-[#1F2937]">Letakkan file gambar di:</p>
          <code className="rounded bg-white px-2 py-1 text-[11px] text-[#6B7280] border border-[#E7E2D9]">{src}</code>
          <p className="text-[11px] text-[#8A9490]">Klik area ini setelah file ditambahkan untuk memperbesar.</p>
        </div>
      )}
      {!broken && <span className="absolute bottom-2 right-2 rounded-lg bg-black/55 px-2 py-1 text-[10px] font-medium text-white opacity-90">Klik untuk perbesar</span>}
    </button>
    {open && !broken ? (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={() => setOpen(false)} role="dialog" aria-modal="true">
        <div className="max-h-full max-w-5xl overflow-auto rounded-2xl bg-white p-2" onClick={e => e.stopPropagation()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="h-auto max-h-[85vh] w-auto max-w-full object-contain" />
          <div className="flex justify-end p-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-[#E7E2D9] px-3 py-1.5 text-sm text-[#374151]">Tutup</button></div>
        </div>
      </div>
    ) : null}
  </>;
}

function Screen1({ content, lkpdId, answers, setAns, checkCheckpoint, checkpointOk, checkpointMsg, compact }: any) {
  const c = content as any;
  const isLkpd1 = lkpdId === "lkpd-1";
  const dugaan = (c.dugaanAwal || []) as string[];

  return <div className={compact ? "flex h-full min-h-0 flex-col gap-3" : "mt-5 space-y-5"}>
    {/* Kasus pemantik */}
    {isLkpd1 && c.kasus?.title ? (
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-3">
          <div className="rounded-xl border border-[#DCEAE6] bg-[#F7FAF9] p-4">
            <p className="font-medium text-[#1F2937]">{c.kasus.title}</p>
            <p className="mt-2 text-sm leading-6 text-[#4B5563]">{c.kasus.narasi}</p>
            <p className="mt-3 text-xs leading-5 text-[#475569]">
              <b className="text-[#0F766E]">Tugas pengamatan kemasan:</b> Putar botol 3D di sebelah kanan ke sisi belakang (atau klik tombol <b>Tampilan 2D</b>) untuk membaca daftar komposisinya secara langsung.
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs font-medium text-[#475569]">Gambar asli komposisi kemasan</p>
            <ZoomableImage src="/images/lkpd/lkpd1-komposisi.jpg" alt="Foto asli komposisi kemasan minuman biru Raka" className="h-[180px]" />
          </div>
        </div>
        <Bottle3D title={c.kasus.title} composition={c.kasus.komposisi || []} />
      </div>
    ) : (
      <>
        {c.kasus?.title && <div className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4"><p className="font-medium text-[#1F2937]">{c.kasus.title}</p><p className="mt-2 text-sm leading-6 text-[#4B5563]">{c.kasus.narasi}</p></div>}
        {c.kasus?.komposisi && <Bottle3D title={c.kasus.title} composition={c.kasus.komposisi} />}
        {Array.isArray(c.kasus) && !c.ujiKunyit && !c.bidangJigsaw && <div className="space-y-3">{c.kasus.map((k: any) => <div key={k.kode || k.title} className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4"><p className="font-medium text-[#1F2937]">{k.kode ? `Kasus ${k.kode}: ` : ""}{k.title || k.judul}</p><p className="mt-1 text-sm text-[#4B5563]">{k.deskripsi}</p>{k.fokus && <p className="mt-1 text-xs text-[#6B7280]">Fokus: {k.fokus}</p>}</div>)}</div>}

        {Array.isArray(c.kasus) && c.bidangJigsaw && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] xl:items-start">
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#1F2937]">Kasus pemantik</p>
              {c.kasus.map((k: any) => (
                <div key={k.kode || k.title} className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4">
                  <p className="font-medium text-[#1F2937]">{k.title || k.judul}</p>
                  <p className="mt-1 text-sm leading-6 text-[#4B5563]">{k.deskripsi}</p>
                  {k.fokus && <p className="mt-1 text-xs text-[#6B7280]">Fokus: {k.fokus}</p>}
                </div>
              ))}
            </div>
            <VapeAerosol3D />
          </div>
        )}

        {Array.isArray(c.kasus) && c.ujiKunyit && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] xl:items-start">
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#1F2937]">Pilih & pahami kasus kelompok</p>
              {c.kasus.map((k: any) => (
                <div key={k.kode || k.title} className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4">
                  <p className="font-medium text-[#1F2937]">{k.kode ? `Kasus ${k.kode}: ` : ""}{k.title || k.judul}</p>
                  <p className="mt-1 text-sm leading-6 text-[#4B5563]">{k.deskripsi}</p>
                  {k.fokus && <p className="mt-1 text-xs leading-5 text-[#6B7280]">Fokus: {k.fokus}</p>}
                </div>
              ))}
            </div>
            <TurmericTest3D />
          </div>
        )}
        {c.dilema && (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,340px)_minmax(0,1fr)] xl:items-start">
            <div className="space-y-3">
              <p className="text-sm font-medium text-[#1F2937]">Pilih dilema</p>
              {c.dilema.map((d: any) => (
                <div key={d.kode} className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4">
                  <p className="font-medium text-[#1F2937]">{d.title}</p>
                  <p className="mt-1 text-sm leading-6 text-[#4B5563]">{d.deskripsi}</p>
                  <p className="mt-1 text-xs text-[#0F766E]">Luaran: {d.luaran}</p>
                </div>
              ))}
            </div>
            <DecisionBalance3D />
          </div>
        )}
      </>
    )}

    {/* Hipotesis */}
    <div className={compact ? "shrink-0" : ""}>
      <p className="text-sm font-bold text-[#1F2937]">{isLkpd1 ? "Hipotesisku (3 Pertanyaan)" : "Hipotesis (jawab mandiri, tidak dinilai benar-salah)"}</p>
      <p className="text-sm text-[#1F2937]">{isLkpd1 ? "Ditampilkan ulang di Layar 5 untuk menguji apakah dugaanmu berubah" : "Hipotesis (jawab mandiri, tidak dinilai benar-salah)"}</p>
      {isLkpd1 ? (
        <div className="mt-3 flex flex-col gap-3 md:flex-row">
          <div className={`flex-1 rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] ${compact ? "p-3" : "p-4"}`}>
            <FieldLabel>1. Menurutmu, apa yang membuat minuman Raka terasa manis padahal tertulis "0% Gula"?</FieldLabel>
            <TextArea value={answers["dugaan_0"] || ""} onChange={v => setAns("dugaan_0", v)} placeholder="Tuliskan jawaban mu disini" rows={compact ? 3 : 4} className={compact ? "min-h-[84px]" : ""} />
            <WordCounter text={answers["dugaan_0"] || ""} min={10} />
          </div>
          <div className={`flex-1 rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] ${compact ? "p-3" : "p-4"}`}>
            <FieldLabel>2. Dari mana warna birunya berasal? Jelaskan dugaanmu.</FieldLabel>
            <TextArea value={answers["dugaan_1"] || ""} onChange={v => setAns("dugaan_1", v)} placeholder="Tuliskan jawaban mu disini" rows={compact ? 3 : 4} className={compact ? "min-h-[84px]" : ""} />
            <WordCounter text={answers["dugaan_1"] || ""} min={10} />
          </div>
          <div className={`flex-1 rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] ${compact ? "p-3" : "p-4"}`}>
            <FieldLabel>3. Apakah minuman ini berbahaya? Mengapa kamu berpendapat begitu?</FieldLabel>
            <TextArea value={answers["dugaan_2"] || ""} onChange={v => setAns("dugaan_2", v)} placeholder="Tuliskan jawaban mu disini" rows={compact ? 3 : 4} className={compact ? "min-h-[84px]" : ""} />
            <WordCounter text={answers["dugaan_2"] || ""} min={10} />
          </div>
        </div>
      ) : (
        <div className="mt-3 space-y-4">{dugaan.map((q: string, i: number) => <div key={i}><FieldLabel>{i + 1}. {q}</FieldLabel><TextArea value={answers[`dugaan_${i}`] || ""} onChange={v => setAns(`dugaan_${i}`, v)} placeholder="Tulis hipotesismu..." /></div>)}</div>
      )}
    </div>

    {c.checkpoint1 && <div className={compact ? "shrink-0" : ""}><CheckpointBox cp={c.checkpoint1} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} compact={compact} /></div>}
  </div>;
}

function Screen2({ content, lkpdId, answers, setAns, classId = "", kelompok = "", userName = "" }: any) {
  const c = content as any;
  const rumusan = answers.rumusan || "";
  const rumusanMin = lkpdId === "lkpd-1" ? 8 : 0;
  const groupId = classId && kelompok ? makeGroupId(classId, kelompok) : "";
  const productRows = React.useMemo(() => parseProductsFromAnswers(answers.group_products), [answers.group_products]);
  const [organizeReadOnly, setOrganizeReadOnly] = React.useState(false);

  if (lkpdId === "lkpd-1") {
    return <div className="mt-5 space-y-6">
      <Lkpd1Screen2Organize
        groupId={groupId}
        groupName={kelompok}
        productsValid={validateGroupProducts(productRows).ok}
        onStateChange={(s) => {
          setOrganizeReadOnly(s.isReadOnly);
          setAns("__l1s2_roles_ok", s.roles.slice(0, 4).every((r) => r.memberUserId) ? "1" : "0");
          setAns("__l1s2_rumusan_ok", s.rumusan.trim().length >= 10 ? "1" : "0");
          setAns("__l1s2_published_complete", s.hasPublishedComplete ? "1" : "0");
          setAns("__l1s2_unsent", s.hasUnsentChanges ? "1" : "0");
          setAns("__l1s2_is_filler", s.isFiller ? "1" : "0");
        }}
      />

      <GroupProductsTable
        groupId={groupId}
        groupName={kelompok}
        currentUserName={userName}
        value={productRows}
        onChange={(rows) => setAns("group_products", JSON.stringify(rows))}
        readOnly={organizeReadOnly}
      />
    </div>;
  }

  return <div className="mt-5 space-y-5">
    <div><FieldLabel>Nama kelompok / kode kelompok</FieldLabel><Input value={answers.kelompok || ""} onChange={v => setAns("kelompok", v)} placeholder="Contoh: Kelompok 1 / IX-A" /></div>
    {c.peranKelompok && <div><p className="text-sm font-medium text-[#1F2937]">Pembagian peran</p><div className="mt-2 grid gap-3 sm:grid-cols-2">{c.peranKelompok.map((p: string, i: number) => <div key={i}><FieldLabel>{p}</FieldLabel><Input value={answers[`peran_${i}`] || ""} onChange={v => setAns(`peran_${i}`, v)} placeholder="Nama murid" /></div>)}</div></div>}
    {c.bidangJigsaw && <div><p className="text-sm font-medium text-[#1F2937]">Pilih bidang ahli (Jigsaw)</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{c.bidangJigsaw.map((b: any) => <label key={b.kode} className="flex items-center gap-2 rounded-xl border border-[#E7E2D9] p-3 text-sm"><input type="radio" name="jigsaw" checked={answers.jigsaw === b.kode} onChange={() => setAns("jigsaw", b.kode)} /><span><span className="font-semibold">Bidang {b.kode}:</span> {b.nama}</span></label>)}</div></div>}
    <div>
      <FieldLabel>Rumusan pertanyaan penyelidikan / masalah utama kelompok</FieldLabel>
      <TextArea value={rumusan} onChange={v => setAns("rumusan", v)} placeholder="Tuliskan rumusan pertanyaan kelompok..." />
      {rumusanMin > 0 ? <WordCounter text={rumusan} min={rumusanMin} /> : null}
    </div>
    <div><FieldLabel>Rencana / alternatif yang akan diselidiki (minimal 3 poin, pisahkan baris)</FieldLabel><TextArea value={answers.rencana || ""} onChange={v => setAns("rencana", v)} rows={4} placeholder={"1. ...\n2. ...\n3. ..."} /></div>
  </div>;
}

function Screen3({ content, answers, setAns, checkCheckpoint, checkpointOk, checkpointMsg, practicumPause, setPracticumPause, lkpdId, classId = "", kelompok = "", userName = "" }: any) {
  const c = content as any;
  const groupId = classId && kelompok ? makeGroupId(classId, kelompok) : "";
  const products = React.useMemo(() => parseProductsFromAnswers(answers.group_products), [answers.group_products]);

  // (Tabel 1 LKPD 1 sekarang menggunakan komponen terstruktur + grafik otomatis.)

  return <div className="mt-5 space-y-5">
    {lkpdId === "lkpd-2" && <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCEAE6] bg-[#F3FAF8] p-3"><p className="text-sm text-[#1F2937]">Mode praktikum: jeda deteksi idle (sesuai rancangan, maks 15 menit).</p><button onClick={() => setPracticumPause(!practicumPause)} className="inline-flex items-center gap-2 rounded-lg border border-[#B9D8D2] bg-white px-3 py-1.5 text-xs font-medium text-[#0F766E]">{practicumPause ? <><PlayCircle className="size-4" />Lanjutkan Deteksi</> : <><PauseCircle className="size-4" />Sedang Praktikum</>}</button>{practicumPause && <span className="text-xs text-amber-700">Idle dipause</span>}</div>}
    {c.tabel1Kolom && lkpdId === "lkpd-1" ? (
      <GroupAdditivesTable
        groupId={groupId}
        groupName={kelompok}
        products={products}
        currentUserName={userName}
        onValidityChange={(ok) => setAns("group_additives_valid", ok ? "1" : "0")}
        onSummaryChange={(rows) => setAns("group_additives_summary", JSON.stringify(rows))}
      />
    ) : c.tabel1Kolom ? (
      <div><FieldLabel>Tabel 1 — Klasifikasi Zat Aditif (isi minimal 3 baris, pisahkan kolom dengan &quot; | &quot;)</FieldLabel><p className="mb-2 text-xs text-[#6B7280]">Format: Nama Merk | Nama Bahan | Kode INS | Golongan | Fungsi | Alami/Sintetis</p><TextArea rows={6} value={answers.tabel1 || ""} onChange={v => setAns("tabel1", v)} placeholder={"Contoh:\nMinuman Biru Raka | Sukralosa | 955 | Pemanis | Memberi rasa manis | Sintetis\nMinuman Biru Raka | Biru berlian FCF | 133 | Pewarna | Memberi warna biru | Sintetis"} /></div>
    ) : null}

    {c.ujiKunyit && <TurmericTest3D />}

    {c.ujiKunyit && <div className="rounded-xl border border-[#E7E2D9] p-4"><p className="text-sm font-medium text-[#1F2937]">Tabel 2 — Uji Kertas Kunyit</p><p className="mt-1 text-sm text-[#6B7280]">Kontrol negatif: {c.ujiKunyit.kontrolNegatif}. Kontrol positif: {c.ujiKunyit.kontrolPositif}.</p><div className="mt-3 space-y-3"><div><FieldLabel>Hasil kontrol negatif</FieldLabel><Input value={answers.uji_negatif || ""} onChange={v => setAns("uji_negatif", v)} placeholder="Warna/hasil..." /></div><div><FieldLabel>Hasil kontrol positif</FieldLabel><Input value={answers.uji_positif || ""} onChange={v => setAns("uji_positif", v)} placeholder="Warna/hasil..." /></div><div><FieldLabel>Hasil sampel kelompok (warna + interpretasi)</FieldLabel><TextArea value={answers.uji_sampel || ""} onChange={v => setAns("uji_sampel", v)} /></div></div></div>}

    {c.adi && <AdiCalculator answers={answers} setAns={setAns} />}

    {c.tabelRantai && <div><p className="text-sm font-medium text-[#1F2937]">Tabel Rantai Sebab-Akibat (5 tahap)</p><div className="mt-2 space-y-3">{c.tabelRantai.map((t: string, i: number) => <div key={i}><FieldLabel>{i + 1}. {t}</FieldLabel><TextArea value={answers[`rantai_${i}`] || ""} onChange={v => setAns(`rantai_${i}`, v)} rows={2} /></div>)}</div></div>}

    {c.kriteria && <div><p className="text-sm font-medium text-[#1F2937]">Matriks Keputusan (skor 1–3 + alasan wajib)</p><div className="mt-2 overflow-x-auto"><table className="w-full text-sm border border-[#E7E2D9]"><thead className="bg-[#FAF8F4]"><tr><th className="px-3 py-2 text-left border-b border-[#E7E2D9]">Kriteria</th><th className="px-3 py-2 text-left border-b border-[#E7E2D9]">Skor (1-3)</th><th className="px-3 py-2 text-left border-b border-[#E7E2D9]">Alasan (wajib)</th></tr></thead><tbody>{c.kriteria.map((k: string, i: number) => (<tr key={i} className="odd:bg-white even:bg-[#FCFAF7]"><td className="px-3 py-2 border-b border-[#EFEAE2]">{k}</td><td className="px-3 py-2 border-b border-[#EFEAE2]"><select value={answers[`mk_skor_${i}`] || ""} onChange={e => setAns(`mk_skor_${i}`, e.target.value)} className="rounded-lg border border-[#E7E2D9] px-2 py-1"><option value="">-</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></td><td className="px-3 py-2 border-b border-[#EFEAE2]"><input value={answers[`mk_alasan_${i}`] || ""} onChange={e => setAns(`mk_alasan_${i}`, e.target.value)} className="w-full rounded-lg border border-[#E7E2D9] px-2 py-1" placeholder="Alasan..." /></td></tr>))}</tbody></table></div><p className="mt-2 text-sm text-[#1F2937]">Total skor: <span className="font-semibold">{c.kriteria.reduce((acc: number, _: any, i: number) => acc + (Number(answers[`mk_skor_${i}`] || 0) || 0), 0)}</span></p></div>}

    <div>
      <p className="text-sm font-medium text-[#1F2937]">Pertanyaan Analisis Mendalam (LKPD 1)</p>
      <div className="mt-3 space-y-4">
        {(c.analisis || ["Tuliskan hasil analisis kelompok berdasarkan data/bukti yang kalian kumpulkan."]).map((item: any, i: number) => {
          const q = typeof item === "string" ? item : item.q;
          const placeholder = typeof item === "string" ? `Tulis jawaban pertanyaan ${i + 1}...` : (item.placeholder || `Tulis jawaban pertanyaan ${i + 1}...`);
          const guideLabel = typeof item === "string" ? null : item.alasanLabel;
          const minWords = typeof item === "string" ? 0 : (item.minWords ?? 10);
          const requireKarena = typeof item === "string" ? false : !!item.requireKarena;
          const answerKey = `analisis_${i}`;
          const answerText = answers[answerKey] || "";
          const wc = wordCount(answerText);
          const hasKarena = /\bkarena\b/i.test(answerText);
          const answerOk = minWords > 0 ? (wc >= minWords && (!requireKarena || hasKarena)) : answerText.trim().length > 0;
          return (
            <div key={i} className="rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] p-4">
              <FieldLabel>{i + 1}. {q}</FieldLabel>
              <TextArea value={answerText} onChange={v => setAns(answerKey, v)} rows={3} placeholder={placeholder} />
              {guideLabel ? <p className="mt-2 text-xs text-[#6B7280]">{guideLabel}</p> : null}
              {minWords > 0 ? (
                <div className="mt-1 text-[11px]">
                  <span className={answerOk ? "text-[#0F766E]" : "text-amber-700"}>
                    {wc} / {minWords} kata{requireKarena ? (hasKarena ? "" : " · sertakan kata \"karena\"") : ""}
                  </span>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>

    {c.checkpoint2 && <CheckpointBox cp={c.checkpoint2} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} />}
  </div>;
}

function AdiCalculator({ answers, setAns }: any) {
  const [bb, setBb] = React.useState<number>(Number(answers.adi_bb || 45));
  const [zat, setZat] = React.useState<string>(answers.adi_zat || "Siklamat");
  const [kadar, setKadar] = React.useState<number>(Number(answers.adi_kadar || 200));
  const [jumlah, setJumlah] = React.useState<number>(Number(answers.adi_jumlah || 3));
  const adiMap: Record<string, number> = { "Aspartam": 40, "Siklamat": 11, "Natrium Benzoat": 5 };
  const adi = adiMap[zat] ?? 11;
  const batas = bb * adi;
  const total = kadar * jumlah;
  const persen = batas > 0 ? (total / batas) * 100 : 0;
  const status = persen < 80 ? { label: "Hijau (Aman)", cls: "bg-green-100 text-green-800" } : persen <= 100 ? { label: "Kuning (Waspada)", cls: "bg-yellow-100 text-yellow-800" } : { label: "Merah (Melebihi Batas)", cls: "bg-red-100 text-red-800" };
  return <div className="rounded-xl border border-[#DCEAE6] bg-[#F3FAF8] p-4">
    <p className="text-sm font-semibold text-[#1F2937]">Kalkulator ADI (JECFA) — interaktif</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div><FieldLabel>Berat badan (kg)</FieldLabel><input type="number" value={bb} onChange={e => { const v = Number(e.target.value); setBb(v); setAns("adi_bb", String(v)); }} className="w-full rounded-xl border border-[#D7E7E2] bg-white px-3 py-2 text-sm" /></div>
      <div><FieldLabel>Zat aditif</FieldLabel><select value={zat} onChange={e => { setZat(e.target.value); setAns("adi_zat", e.target.value); }} className="w-full rounded-xl border border-[#D7E7E2] bg-white px-3 py-2 text-sm"><option>Aspartam</option><option>Siklamat</option><option>Natrium Benzoat</option></select></div>
      <div><FieldLabel>Kadar per kemasan (mg)</FieldLabel><input type="number" value={kadar} onChange={e => { const v = Number(e.target.value); setKadar(v); setAns("adi_kadar", String(v)); }} className="w-full rounded-xl border border-[#D7E7E2] bg-white px-3 py-2 text-sm" /></div>
      <div><FieldLabel>Jumlah kemasan/hari</FieldLabel><input type="number" value={jumlah} onChange={e => { const v = Number(e.target.value); setJumlah(v); setAns("adi_jumlah", String(v)); }} className="w-full rounded-xl border border-[#D7E7E2] bg-white px-3 py-2 text-sm" /></div>
    </div>
    <div className="mt-4 grid gap-3 sm:grid-cols-3">
      <div className="rounded-lg bg-white border border-[#DCEAE6] p-3"><p className="text-xs text-[#6B7280]">Batas aman harian</p><p className="text-lg font-semibold text-[#1F2937]">{batas.toFixed(1)} mg</p><p className="text-[11px] text-[#6B7280]">{bb} kg × {adi} mg/kg BB</p></div>
      <div className="rounded-lg bg-white border border-[#DCEAE6] p-3"><p className="text-xs text-[#6B7280]">Total asupan</p><p className="text-lg font-semibold text-[#1F2937]">{total.toFixed(1)} mg</p><p className="text-[11px] text-[#6B7280]">{kadar} × {jumlah} kemasan</p></div>
      <div className="rounded-lg bg-white border border-[#DCEAE6] p-3"><p className="text-xs text-[#6B7280]">Persentase ADI</p><p className="text-lg font-semibold text-[#1F2937]">{persen.toFixed(1)}%</p><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.cls}`}>{status.label}</span></div>
    </div>
    <div className="mt-3 h-2.5 rounded-full bg-[#E5E7EB]"><div className={`h-2.5 rounded-full ${persen > 100 ? "bg-red-500" : persen >= 80 ? "bg-yellow-500" : "bg-green-500"}`} style={{ width: `${Math.min(100, persen)}%` }} /></div>
  </div>;
}

function getLkpd1Recap(answers: Answers) {
  // Prefer current LKPD-1 format (group_products + additives summary from Tabel 1).
  let products: any[] = parseProductsFromAnswers(answers.group_products);
  if (products.length === 0) {
    try { const pr = JSON.parse(answers.lkpd1_products || "[]"); if (Array.isArray(pr)) products = pr; } catch { }
  }

  const filled = products.filter((r: any) => r?.brand || r?.namaMerk || r?.composition || r?.komposisi || r?.additivesRaw || r?.zatAditif);
  const names = filled.map((r: any) => r.brand || r.namaMerk).filter(Boolean);
  const zatTextsFromProducts = filled.map((r: any) => String(r.additivesRaw || r.zatAditif || "")).filter(Boolean).join(", ");

  let additives: any[] = [];
  try {
    const raw = JSON.parse(answers.group_additives_summary || "[]");
    if (Array.isArray(raw)) additives = raw;
  } catch { }

  const additiveNames = additives.map((a: any) => String(a?.name || "").trim()).filter(Boolean);
  const syntheticNames = additives.filter((a: any) => String(a?.origin || "").toLowerCase() === "sintetis").map((a: any) => String(a?.name || "").trim()).filter(Boolean);
  const naturalNames = additives.filter((a: any) => String(a?.origin || "").toLowerCase() === "alami").map((a: any) => String(a?.name || "").trim()).filter(Boolean);

  const allText = `${zatTextsFromProducts}\n${additiveNames.join(", ")}\n${answers.tabel1 || ""}`.toLowerCase();
  const syntheticKeywords = ["tartrazin", "sunset", "karamel", "pewarna", "msg", "mononatrium", "natrium benzoat", "benzoat", "sorbat", "aspartam", "siklamat", "sakarin", "sukralosa", "asesulfam", "nitrit", "nitrat", "tb hq", "tbhq", "bht", "bha", "sintetis"];
  const naturalKeywords = ["gula", "garam", "kurkumin", "daun suji", "nanas", "karamel alami", "asam sitrat", "cuka", "pektin", "lesitin", "kitosan", "alami"];
  const isSynthetic = syntheticNames.length > 0 || syntheticKeywords.some(k => allText.includes(k));
  const isNatural = naturalNames.length > 0 || naturalKeywords.some(k => allText.includes(k));

  const zatCountMatch = additives.length > 0
    ? additives.length
    : ((answers.tabel1 || "").trim() ? (answers.tabel1 || "").trim().split(/\n+/).filter(Boolean).length : (zatTextsFromProducts ? zatTextsFromProducts.split(",").map((x: string) => x.trim()).filter(Boolean).length : 0));

  const categoryCounts = new Map<string, number>();
  for (const a of additives) {
    const cat = String(a?.category || "").trim();
    if (!cat) continue;
    categoryCounts.set(cat, (categoryCounts.get(cat) || 0) + 1);
  }
  let dominant = "zat aditif";
  if (categoryCounts.size > 0) {
    dominant = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1])[0][0];
  } else {
    dominant = allText.includes("pewarna") ? "pewarna" : allText.includes("pemanis") ? "pemanis" : allText.includes("pengawet") ? "pengawet" : allText.includes("penyedap") || allText.includes("msg") ? "penyedap rasa" : "zat aditif";
  }

  const sintetisText = syntheticNames.length > 0 ? syntheticNames.join(", ") : (isSynthetic ? (zatTextsFromProducts || additiveNames.join(", ") || "terdeteksi (lihat Tabel 1)") : "-");
  const alamiText = naturalNames.length > 0 ? naturalNames.join(", ") : (isNatural ? "terdeteksi (lihat Tabel 1/label)" : "-");

  return { produk: names.length ? names.join(", ") : "-", total: zatCountMatch, dominant, sintetis: sintetisText, alami: alamiText, zatList: zatTextsFromProducts || additiveNames.join(", ") };
}

function Lkpd1Screen4({ answers, setAns }: { answers: Answers; setAns: (k: string, v: string) => void }) {
  const recap = getLkpd1Recap(answers);
  function fillAuto() {
    const updates: Record<string, string> = {};
    if (recap.produk !== "-") updates.simpulan_produk = recap.produk;
    if (recap.total) updates.simpulan_jumlah = String(recap.total);
    if (recap.dominant && recap.dominant !== "zat aditif") updates.simpulan_golongan = recap.dominant;
    if (recap.sintetis !== "-") updates.simpulan_sintetis = recap.sintetis;
    if (recap.alami !== "-") updates.simpulan_alami = recap.alami;
    // Jika data sumber belum ada, tetap isi kosong agar user sadar field mana yang belum punya sumber.
    if (Object.keys(updates).length === 0) return;
    Object.entries(updates).forEach(([k, val]) => setAns(k, val));
  }
  const v = (k: string) => answers[k] || "";
  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-lg font-semibold text-[#1F2937]">Simpulan Kelompok &amp; Sajian Hasil Penyelidikan Produk</h3>
      </div>

      <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-[#1F2937]">Rekap Otomatis Temuan Kelompok (Terhubung dari Layar 2 &amp; Layar 3)</p>
          </div>
          <button type="button" onClick={fillAuto} className="inline-flex shrink-0 items-center rounded-lg border border-[#B9D8D2] bg-white px-4 py-2 text-sm font-medium text-[#1B6463] hover:bg-[#F3FAF8]">
            Isi Otomatis Angka &amp; Zat ke Simpulan
          </button>
        </div>

        <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
          <div className="text-sm text-[#374151]"><span className="text-[#6B7280]">Produk Diteliti:</span> <span className="font-medium text-[#1F2937]">{recap.produk}</span></div>
          <div className="text-sm text-[#374151]"><span className="text-[#6B7280]">Zat Sintetis:</span> <span className="font-medium text-[#1F2937]">{recap.sintetis}</span></div>
          <div className="text-sm text-[#374151]"><span className="text-[#6B7280]">Total Bahan Terklasifikasi:</span> <span className="font-medium text-[#1F2937]">{recap.total ? `${recap.total} zat` : "-"} {recap.total ? `(Dominan: ${recap.dominant})` : ""}</span></div>
          <div className="text-sm text-[#374151]"><span className="text-[#6B7280]">Zat Alami:</span> <span className="font-medium text-[#1F2937]">{recap.alami}</span></div>
        </div>

        <p className="mt-5 text-sm text-[#4B5563]">Lengkapi simpulan kelompok berbasis bukti di bawah ini, lalu siapkan juru bicara untuk presentasi.</p>

        <div className="mt-4 rounded-xl border border-[#E7E2D9] bg-[#FCFBF8] p-4 text-sm leading-8 text-[#374151]">
          <p>
            &quot;Jajanan yang kami selidiki (
            <input value={v("simpulan_produk")} onChange={(e) => setAns("simpulan_produk", e.target.value)} placeholder="nama produk" className="mx-1 inline-block w-40 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            ) mengandung
            <input value={v("simpulan_jumlah")} onChange={(e) => setAns("simpulan_jumlah", e.target.value)} placeholder="jumlah" className="mx-1 inline-block w-20 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            jenis zat aditif. Golongan yang paling banyak ditemukan adalah
            <input value={v("simpulan_golongan")} onChange={(e) => setAns("simpulan_golongan", e.target.value)} placeholder="golongan" className="mx-1 inline-block w-36 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            , yang berfungsi untuk
            <input value={v("simpulan_fungsi")} onChange={(e) => setAns("simpulan_fungsi", e.target.value)} placeholder="fungsi" className="mx-1 inline-block w-44 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            . Zat aditif sintetis yang kami temukan antara lain
            <input value={v("simpulan_sintetis")} onChange={(e) => setAns("simpulan_sintetis", e.target.value)} placeholder="zat sintetis" className="mx-1 inline-block w-52 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            , sedangkan yang alami antara lain
            <input value={v("simpulan_alami")} onChange={(e) => setAns("simpulan_alami", e.target.value)} placeholder="zat alami" className="mx-1 inline-block w-44 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            . Berdasarkan temuan ini, kami menyimpulkan bahwa
            <input value={v("simpulan_kesimpulan")} onChange={(e) => setAns("simpulan_kesimpulan", e.target.value)} placeholder="kesimpulan kelompok" className="mx-1 inline-block w-72 max-w-full rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            .&quot;
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
        <p className="text-sm font-semibold text-[#1F2937]">Rekomendasi &amp; Alternatif Jajanan Lebih Aman untuk Produk yang Kalian Selidiki</p>
        <textarea
          value={v("rekomendasi_aman")}
          onChange={(e) => setAns("rekomendasi_aman", e.target.value)}
          rows={4}
          placeholder="Tuliskan alasan keamanan produk yang kalian teliti dan saran pengganti yang lebih sehat untuk teman sekelas..."
          className="mt-3 min-h-[100px] w-full resize-y rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#1B6463] focus:ring-2 focus:ring-[#1B6463]/10"
        />
      </div>
    </div>
  );
}

function Screen4({ content, answers, setAns }: any) {
  const c = content as any;
  if (c.tabel1Kolom) {
    return <div className="mt-5"><Lkpd1Screen4 answers={answers} setAns={setAns} /></div>;
  }
  return <div className="mt-5 space-y-5">
    <div className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4"><p className="text-sm text-[#4B5563]">Susun hasil karya kelompok berdasarkan temuan penyelidikan. Gunakan bukti/data, bukan opini saja.</p></div>
    {c.kriteria ? <div><FieldLabel>Keputusan akhir & rencana aksi / skrip penolakan asertif 4 langkah (atau rencana poster edukasi)</FieldLabel><TextArea rows={6} value={answers.hasil_karya || ""} onChange={v => setAns("hasil_karya", v)} placeholder={"Tuliskan:\\n1. Keputusan akhir\\n2. Alasan berbasis bukti\\n3. Langkah aksi / skrip penolakan asertif\\n4. Komitmen pribadi"} /></div>
      : <div><FieldLabel>Simpulan kelompok / laporan hasil karya</FieldLabel><TextArea rows={6} value={answers.hasil_karya || ""} onChange={v => setAns("hasil_karya", v)} placeholder="Tuliskan simpulan/laporan kelompok berdasarkan bukti..." /></div>}
    <div><FieldLabel>Rujukan bukti/data yang dipakai (dari LKPD/tabel/uji/kartu info)</FieldLabel><TextArea value={answers.bukti_rujukan || ""} onChange={v => setAns("bukti_rujukan", v)} /></div>
  </div>;
}

function Screen5({ content, answers, setAns, reflection, setReflection, awayCount, awayTotalSec, idleCount }: any) {
  const c = content as any;
  const isLkpd1 = !!c.tabel1Kolom;
  const awayMin = (awayTotalSec / 60).toFixed(1);
  return <div className="mt-5 space-y-5">
    <div>
      <h3 className="text-lg font-semibold text-[#1F2937]">{isLkpd1 ? "Perbandingan dengan Dugaan Awal & Refleksi Fokus" : "Evaluasi & Refleksi"}</h3>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
      <p className="text-sm font-semibold text-[#1F2937]">Dugaan Awalku (Dari Layar 1)</p>
      <div className="mt-3 space-y-3">
        {(c.dugaanAwal || []).map((q: string, i: number) => (
          <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-3">
            <p className="text-xs font-medium text-[#6B7280]">{i + 1}. {q}</p>
            <p className="mt-1 text-sm text-[#374151] whitespace-pre-wrap">{answers[`dugaan_${i}`] || "(belum diisi)"}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
      <p className="text-sm font-semibold text-[#1F2937]">{isLkpd1 ? "Simpulan Akhir & Perubahan Pemahaman (Setelah Penyelidikan)" : "Refleksi Akhir"}</p>
      <div className="mt-3 space-y-4">
        {(c.refleksi || ["Apa yang berubah dari pemahamanmu?", "Apa langkah nyata yang akan kamu lakukan?"]).map((item: any, i: number) => {
          const q = typeof item === "string" ? item : (item?.q ?? "");
          const placeholder = typeof item === "string" ? "Tulis jawabanmu..." : (item?.placeholder || "Tulis jawabanmu...");
          const guide = typeof item === "string" ? null : item?.guide;
          return (
            <div key={i}>
              <FieldLabel>{q}</FieldLabel>
              <TextArea value={answers[`refleksi_${i}`] || ""} onChange={v => setAns(`refleksi_${i}`, v)} placeholder={placeholder} />
              {guide ? <p className="mt-1.5 text-[11px] text-[#6B7280]">{guide}</p> : null}
            </div>
          );
        })}
      </div>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-[#F3FAF8] p-5">
      <p className="text-sm font-semibold text-[#1F2937]">Langkah 1: Refleksi Fokus Mandiri (Nilai Dirimu Terlebih Dahulu)</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <FieldLabel>Skor Fokusku Hari Ini (1 = Sangat Terdistraksi, 5 = Sangat Fokus)</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5].map(n => (
              <button key={n} type="button" onClick={() => setReflection({ ...reflection, fokus: String(n) })} className={`min-w-[44px] rounded-lg border px-3 py-2 text-sm font-medium ${reflection.fokus === String(n) ? "bg-[#1B6463] text-white border-[#1B6463]" : "bg-white border-[#D7E7E2] text-[#374151] hover:bg-[#F7FAF9]"}`}>
                Skor {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <FieldLabel>Sumber Gangguan Utama</FieldLabel>
          <select value={reflection.gangguan} onChange={e => setReflection({ ...reflection, gangguan: e.target.value })} className="w-full rounded-xl border border-[#D7E7E2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1B6463]">
            <option value="">Pilih...</option>
            <option>Notifikasi HP</option>
            <option>Teman</option>
            <option>Tab/aplikasi lain</option>
            <option>Game/media sosial</option>
            <option>Mengantuk/lelah</option>
            <option>Tidak ada</option>
            <option>Lainnya</option>
          </select>
        </div>
      </div>
      <div className="mt-4">
        <FieldLabel>Catatan refleksi fokus</FieldLabel>
        <TextArea value={reflection.note} onChange={(v: string) => setReflection({ ...reflection, note: v })} placeholder="Apa yang akan kamu perbaiki pada sesi berikutnya?" rows={2} />
      </div>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
      <p className="text-sm font-semibold text-[#1F2937]">Langkah 2: Data Fokus Aktualmu Hari Ini (Metakognisi)</p>
      <div className="mt-3 rounded-xl border border-[#E7E2D9] bg-[#FCFBF8] p-4">
        <p className="text-sm text-[#374151]">&quot;Hari ini kamu keluar halaman <span className="font-semibold text-[#1F2937]">{awayCount} kali</span>, total <span className="font-semibold text-[#1F2937]">{awayMin} menit</span>. Apakah itu sesuai dengan penilaianmu?&quot;</p>
        <p className="mt-2 text-xs text-[#6B7280]">Peringatan idle: {idleCount} kali. Gunakan data ini sebagai bahan refleksi, bukan hukuman.</p>
      </div>
    </div>
  </div>;
}
