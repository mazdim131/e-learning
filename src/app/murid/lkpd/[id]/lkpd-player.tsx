"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Eye, EyeOff, PauseCircle, PlayCircle, Save, ShieldCheck, AlertTriangle, LoaderCircle } from "lucide-react";
import { getLkpdById, LKPD_1, LKPD_2, LKPD_3, LKPD_4, LKPD_SCREENS, type Checkpoint, type LkpdMeta } from "@/lib/content/lkpd";
import dynamic from "next/dynamic";
const Bottle3D = dynamic(() => import("@/components/murid/bottle-3d").then(m => m.Bottle3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-6 text-sm text-[#6B7280]">Memuat model 3D...</div> });
const TurmericTest3D = dynamic(() => import("@/components/murid/turmeric-test-3d").then(m => m.TurmericTest3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-6 text-sm text-[#6B7280]">Memuat simulasi 3D...</div> });
const VapeAerosol3D = dynamic(() => import("@/components/murid/vape-aerosol-3d").then(m => m.VapeAerosol3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-6 text-sm text-[#6B7280]">Memuat objek 3D...</div> });
const DecisionBalance3D = dynamic(() => import("@/components/murid/decision-balance-3d").then(m => m.DecisionBalance3D), { ssr: false, loading: () => <div className="rounded-2xl border border-[#DCEAE6] bg-white p-6 text-sm text-[#6B7280]">Memuat neraca 3D...</div> });

type Props = {
  user: { id: string; name: string };
  lkpdId: string;
  meta: LkpdMeta;
};

type Answers = Record<string, string>;
type SaveState = { answers: Answers; screen: number; version: number; savedAt: string; consent: boolean; reflection: { fokus: string; gangguan: string; note: string } };

const SCREENS = LKPD_SCREENS;

function keyOf(userId: string, lkpdId: string) {
  return `eduguru_lkpd_${userId}_${lkpdId}`;
}

function nowIso() { return new Date().toISOString(); }

function formatDur(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${String(s).padStart(2, "0")}d`;
}

export default function LkpdPlayer({ user, lkpdId, meta }: Props) {
  const storageKey = keyOf(user.id, lkpdId);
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
  const [lastActivity, setLastActivity] = React.useState<number>(Date.now());
  const [practicumPause, setPracticumPause] = React.useState(false);
  const [timerSec, setTimerSec] = React.useState((SCREENS[0].durationMin ?? 3) * 60);
  const [reflection, setReflection] = React.useState({ fokus: "", gangguan: "", note: "" });

  const content = getLkpdById(lkpdId);

  // load
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as SaveState;
      if (parsed && typeof parsed === "object") {
        setAnswers(parsed.answers ?? {});
        setScreen(Math.min(5, Math.max(0, parsed.screen ?? 0)));
        setVersion((parsed.version ?? 1) + 0);
        setSavedAt(parsed.savedAt ?? null);
        setConsent(!!parsed.consent);
        if (parsed.reflection) setReflection(parsed.reflection);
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
      ...next,
    };
    // if next overrides, ensure merged
    const merged: SaveState = { ...payload, ...(next ?? {}) } as SaveState;
    merged.version = version + 1;
    merged.savedAt = nowIso();
    try { localStorage.setItem(storageKey, JSON.stringify(merged)); } catch { }
    setVersion(v => v + 1);
    setSavedAt(merged.savedAt);
    setSaveStatus("saved");
    setTimeout(() => setSaveStatus("idle"), 1200);
  }, [answers, screen, version, consent, reflection, storageKey]);

  // autosave 30s
  React.useEffect(() => {
    const t = setInterval(() => { persist(); }, 30000);
    return () => clearInterval(t);
  }, [persist]);

  // timer per screen
  React.useEffect(() => {
    setTimerSec((SCREENS[screen].durationMin ?? 5) * 60);
  }, [screen]);
  React.useEffect(() => {
    const t = setInterval(() => setTimerSec(s => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [screen]);

  // visibility/blur tracking
  React.useEffect(() => {
    const onHide = () => { setAwayStart(Date.now()); setAwayCount(c => c + 1); };
    const onShow = () => {
      setAwayStart(start => {
        if (start) {
          const dur = Math.max(1, Math.round((Date.now() - start) / 1000));
          setAwayTotalSec(t => t + dur);
          setReturnMsg(`Kamu meninggalkan halaman ${formatDur(dur)}. Tugasmu sekarang: ${SCREENS[screen].title}.`);
        }
        return null;
      });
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
        setIdleMsg(`Masih di sini? Langkah berikutnya: ${SCREENS[Math.min(5, screen + 1)]?.title ?? "selesaikan layar ini"}.`);
        setIdleCount(c => c + 1);
        setLastActivity(Date.now());
      }
    }, 10000);
    return () => { events.forEach(e => window.removeEventListener(e, mark)); clearInterval(t); };
  }, [lastActivity, practicumPause, lkpdId, screen]);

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
      // dugaan awal wajib diisi minimal 1 + checkpoint 1
      const cp = (content as any)?.checkpoint1 as Checkpoint | undefined;
      const dugaanFilled = [0, 1, 2].some(i => (answers[`dugaan_${i}`] ?? "").trim().length > 0);
      return dugaanFilled && (!cp || checkpointOk[cp.id]);
    }
    if (screen === 3) {
      const cp = (content as any)?.checkpoint2 as Checkpoint | undefined;
      return !cp || checkpointOk[cp.id];
    }
    return true;
  }

  function goNext() {
    if (!canNext()) return;
    persist({ screen: Math.min(5, screen + 1) });
    setScreen(s => Math.min(5, s + 1));
    setReturnMsg(null);
  }
  function goPrev() {
    persist({ screen: Math.max(0, screen - 1) });
    setScreen(s => Math.max(0, s - 1));
  }

  if (!content) {
    return <main className="min-h-dvh bg-[#F7F2E9] p-6"><p>LKPD tidak ditemukan.</p></main>;
  }

  const warn2Min = timerSec > 0 && timerSec <= 120;

  return (
    <main className="min-h-dvh bg-[#F7F2E9]">
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
        {/* top bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E5DCD3] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/murid/dashboard" className="inline-flex items-center gap-1 text-sm text-[#6B7280] hover:text-[#1B6463]"><ArrowLeft className="size-4" /> Keluar</Link>
              <span className="text-[#D1D5DB]">/</span>
              <span className="text-sm font-medium text-[#1F2937]">LKPD {meta.order} — {meta.title}</span>
            </div>
            <p className="mt-1 text-xs text-[#737A80]">{user.name} • {current.label}: {current.title}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${warn2Min ? "bg-amber-100 text-amber-800" : "bg-[#F3EFE6] text-[#6B7280]"}`}>
              <Clock className="size-3.5" /> {Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, "0")}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8EF] px-2.5 py-1 text-[11px] font-semibold text-[#1F994D]">
              {saveStatus === "saving" ? <LoaderCircle className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} {saveStatus === "saving" ? "Menyimpan..." : savedAt ? "Tersimpan" : "Siap"}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF4FF] px-2.5 py-1 text-[11px] font-semibold text-[#316DE1]">
              <Eye className="size-3.5" /> Keluar tab: {awayCount}x
            </span>
          </div>
        </div>

        {/* notices */}
        {returnMsg ? (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 size-4 shrink-0" /><div><p className="font-medium">Kembali ke halaman</p><p>{returnMsg}</p></div></div>
          </div>
        ) : null}
        {idleMsg ? (
          <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{idleMsg}</div>
        ) : null}

        {/* progress */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {SCREENS.map((s, i) => (
            <button key={s.id} onClick={() => { if (i <= screen) { persist({ screen: i }); setScreen(i); } }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium border ${i === screen ? "bg-[#1B6463] text-white border-[#1B6463]" : i < screen ? "bg-[#EAF8EF] text-[#1F994D] border-[#CFE8D8]" : "bg-white text-[#6B7280] border-[#E5DCD3]"}`}>
              {s.label}
            </button>
          ))}
        </div>

        {/* screen content */}
        <div className="mt-4 rounded-2xl border border-[#E5DCD3] bg-white p-5 sm:p-6">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#1B6463] uppercase">{current.label} • {SCREENS[screen].type}</p>
          <h2 className="mt-2 text-xl font-semibold text-[#202938]">{current.title}</h2>

          {screen === 0 && <Screen0 user={user} meta={meta} checklist={(content as any).persiapan?.checklist ?? []} keselamatan={(content as any).persiapan?.keselamatan} consent={consent} setConsent={setConsent} />}
          {screen === 1 && <Screen1 content={content} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} />}
          {screen === 2 && <Screen2 content={content} answers={answers} setAns={setAns} />}
          {screen === 3 && <Screen3 content={content} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} practicumPause={practicumPause} setPracticumPause={setPracticumPause} lkpdId={lkpdId} />}
          {screen === 4 && <Screen4 content={content} answers={answers} setAns={setAns} />}
          {screen === 5 && <Screen5 content={content} answers={answers} setAns={setAns} reflection={reflection} setReflection={setReflection} awayCount={awayCount} awayTotalSec={awayTotalSec} idleCount={idleCount} />}

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#EFEAE2] pt-4">
            <button onClick={goPrev} disabled={screen === 0} className="inline-flex items-center gap-2 rounded-xl border border-[#E5DCD3] px-4 py-2 text-sm text-[#374151] disabled:opacity-40"><ArrowLeft className="size-4" /> Sebelumnya</button>
            <div className="text-xs text-[#8A9490]">Simpan otomatis aktif</div>
            {screen < 5 ? (
              <button onClick={goNext} disabled={!canNext()} className="inline-flex items-center gap-2 rounded-xl bg-[#1B6463] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Lanjut <ArrowRight className="size-4" /></button>
            ) : (
              <button onClick={() => { persist(); alert("Refleksi tersimpan. Terima kasih!"); }} className="inline-flex items-center gap-2 rounded-xl bg-[#1F994D] px-4 py-2 text-sm font-semibold text-white"><CheckCircle2 className="size-4" /> Selesai</button>
            )}
          </div>
          {!canNext() && screen !== 5 ? <p className="mt-2 text-right text-xs text-amber-700">Lengkapi isian wajib / checkpoint untuk melanjutkan.</p> : null}
        </div>
      </div>
    </main>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) { return <label className="mb-1.5 block text-sm font-medium text-[#1F2937]">{children}</label>; }
function TextArea({ value, onChange, placeholder, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return <textarea value={value} onChange={e => onChange(e.target.value)} rows={rows} placeholder={placeholder} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#1B6463]" />;
}
function Input({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#1B6463]" />;
}

function Screen0({ user, meta, checklist, keselamatan, consent, setConsent }: { user: { name: string }; meta: LkpdMeta; checklist: string[]; keselamatan?: string[]; consent: boolean; setConsent: (v: boolean) => void }) {
  return <div className="mt-5 space-y-5">
    <div className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4">
      <p className="text-sm font-medium text-[#1F2937]">Identitas</p>
      <p className="mt-1 text-sm text-[#5F6B68]">Nama: <span className="font-medium text-[#1F2937]">{user.name}</span> • LKPD {meta.order}: {meta.title}</p>
      <p className="mt-1 text-sm text-[#5F6B68]">Tujuan: {meta.tujuan}</p>
    </div>
    <div>
      <p className="text-sm font-medium text-[#1F2937]">Daftar Cek Kesiapan</p>
      <ul className="mt-2 space-y-2">{checklist.map((c, i) => (<li key={i} className="flex gap-2 text-sm text-[#4B5563]"><span className="mt-1 size-1.5 shrink-0 rounded-full bg-[#1B6463]" />{c}</li>))}</ul>
    </div>
    {keselamatan?.length ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-sm font-medium text-amber-900">Aturan Keselamatan Kerja</p><ul className="mt-2 space-y-1">{keselamatan.map((k, i) => <li key={i} className="text-sm text-amber-800">• {k}</li>)}</ul></div> : null}
    <div className="rounded-xl border border-[#DCEAE6] bg-white p-4">
      <div className="flex items-start gap-3"><ShieldCheck className="mt-0.5 size-5 text-[#1B6463]" /><div><p className="text-sm font-medium text-[#1F2937]">Kesepakatan Fokus (wajib)</p><p className="mt-1 text-sm text-[#5F6B68]">Sistem akan mencatat durasi layar, perpindahan tab, waktu idle, dan jawaban checkpoint di dalam e-modul ini untuk membantu fokus belajar dan refleksi. Tidak ada rekaman kamera/mikrofon/riwayat browser luar. Data dipakai untuk umpan balik belajar.</p>
        <label className="mt-3 flex items-start gap-2 text-sm text-[#1F2937]"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="mt-1" /> <span>Saya memahami dan menyetujui aturan fokus belajar ini.</span></label>
      </div></div>
    </div>
  </div>;
}

function CheckpointBox({ cp, answers, setAns, checkCheckpoint, checkpointOk, checkpointMsg }: { cp: Checkpoint; answers: Answers; setAns: (k: string, v: string) => void; checkCheckpoint: (cp: Checkpoint) => void; checkpointOk: Record<string, boolean>; checkpointMsg: Record<string, string> }) {
  const val = answers[cp.id] ?? "";
  return <div className="mt-6 rounded-xl border border-[#F0D9A8] bg-[#FFF9ED] p-4">
    <p className="text-sm font-semibold text-[#92400E]">Checkpoint Fokus (wajib)</p>
    <p className="mt-1 text-sm text-[#78350F]">{cp.prompt}</p>
    <div className="mt-3 space-y-2">{cp.options.map(o => (
      <label key={o.key} className="flex items-start gap-2 text-sm text-[#1F2937]"><input type="radio" name={cp.id} checked={val === o.key} onChange={() => setAns(cp.id, o.key)} className="mt-1" /> <span><span className="font-medium uppercase">{o.key}.</span> {o.text}</span></label>
    ))}</div>
    <button onClick={() => checkCheckpoint(cp)} className="mt-3 rounded-lg bg-[#D4820C] px-3 py-1.5 text-xs font-semibold text-white">Cek Jawaban</button>
    {checkpointMsg[cp.id] ? <p className={`mt-2 text-sm ${checkpointOk[cp.id] ? "text-green-700" : "text-red-700"}`}>{checkpointMsg[cp.id]}</p> : null}
  </div>;
}

function Screen1({ content, answers, setAns, checkCheckpoint, checkpointOk, checkpointMsg }: any) {
  const c = content as any;
  return <div className="mt-5 space-y-5">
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
              <p className="mt-1 text-xs text-[#1B6463]">Luaran: {d.luaran}</p>
            </div>
          ))}
        </div>
        <DecisionBalance3D />
      </div>
    )}
    <div>
      <p className="text-sm font-medium text-[#1F2937]">Dugaan Awalku (jawab sendiri, tidak dinilai benar-salah)</p>
      <div className="mt-3 space-y-4">{(c.dugaanAwal || []).map((q: string, i: number) => <div key={i}><FieldLabel>{i + 1}. {q}</FieldLabel><TextArea value={answers[`dugaan_${i}`] || ""} onChange={v => setAns(`dugaan_${i}`, v)} placeholder="Tulis dugaanmu..." /></div>)}</div>
    </div>
    {c.checkpoint1 && <CheckpointBox cp={c.checkpoint1} answers={answers} setAns={setAns} checkCheckpoint={checkCheckpoint} checkpointOk={checkpointOk} checkpointMsg={checkpointMsg} />}
  </div>;
}

type ProductRow = { namaMerk: string; komposisi: string; zatAditif: string };
const EMPTY_PRODUCTS: ProductRow[] = [
  { namaMerk: "", komposisi: "", zatAditif: "" },
  { namaMerk: "", komposisi: "", zatAditif: "" },
  { namaMerk: "", komposisi: "", zatAditif: "" },
];
function parseProducts(raw?: string): ProductRow[] {
  try {
    const p = JSON.parse(raw || "[]");
    if (Array.isArray(p) && p.length >= 3) return p.slice(0, 4).map((r: any) => ({ namaMerk: r?.namaMerk ?? "", komposisi: r?.komposisi ?? "", zatAditif: r?.zatAditif ?? "" }));
  } catch { }
  return EMPTY_PRODUCTS.map((r) => ({ ...r }));
}
function syncProductsToTable1(rows: ProductRow[]) {
  const lines = rows
    .filter((r) => r.namaMerk.trim() || r.komposisi.trim() || r.zatAditif.trim())
    .map((r) => `${r.namaMerk || "-"} | ${r.zatAditif || "-"} | (kode INS) | (golongan) | (fungsi) | (alami/sintetis)`);
  return lines.join("\n");
}

function ProductTable({ answers, setAns }: { answers: Answers; setAns: (k: string, v: string) => void }) {
  const rows = parseProducts(answers.lkpd1_products);
  function updateRows(next: ProductRow[]) {
    setAns("lkpd1_products", JSON.stringify(next));
    const prevAuto = syncProductsToTable1(rows);
    const currentT1 = answers.tabel1 || "";
    if (!currentT1.trim() || currentT1.trim() === prevAuto.trim()) {
      setAns("tabel1", syncProductsToTable1(next));
    }
  }
  function setRow(i: number, field: keyof ProductRow, value: string) {
    const next = rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r));
    updateRows(next);
  }
  function addRow() {
    if (rows.length >= 4) return;
    updateRows([...rows, { namaMerk: "", komposisi: "", zatAditif: "" }]);
  }
  function removeRow(i: number) {
    if (rows.length <= 3) return;
    updateRows(rows.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-bold text-[#1F2937]">3. Daftar 3–4 Produk Jajanan Kelompok (Tanpa Unggah Foto)</p>
        <p className="mt-1 text-sm text-[#64748B]">Data ini otomatis terhubung ke Tabel 1 (Layar 3) dan Hasil Karya (Layar 4).</p>
      </div>

      {rows.length < 4 && (
        <button type="button" onClick={addRow} className="inline-flex items-center gap-2 rounded-lg bg-[#0E6F40] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0B5C35]">
          <span className="text-base leading-none">+</span> Tambah Produk ke-4
        </button>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8FAFC] text-left">
              <th className="w-16 border-b border-[#E2E8F0] px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">No</th>
              <th className="w-[220px] border-b border-[#E2E8F0] px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">Nama Merk</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">Catat Komposisi (Dari Label Kemasan)</th>
              <th className="border-b border-[#E2E8F0] px-4 py-3 text-xs font-bold uppercase tracking-wide text-[#64748B]">Zat Aditif yang Ditemukan</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="align-top">
                <td className="border-b border-[#F1F5F9] px-4 py-4 text-sm text-[#334155]">{i + 1}</td>
                <td className="border-b border-[#F1F5F9] px-4 py-4">
                  <input
                    value={row.namaMerk}
                    onChange={(e) => setRow(i, "namaMerk", e.target.value)}
                    placeholder="Contoh: Teh Botol"
                    className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#0E6F40] focus:ring-2 focus:ring-[#0E6F40]/10"
                  />
                </td>
                <td className="border-b border-[#F1F5F9] px-4 py-4">
                  <textarea
                    value={row.komposisi}
                    onChange={(e) => setRow(i, "komposisi", e.target.value)}
                    placeholder="Salin komposisi dari label kemasan..."
                    rows={3}
                    className="min-h-[88px] w-full resize-y rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#0E6F40] focus:ring-2 focus:ring-[#0E6F40]/10"
                  />
                </td>
                <td className="border-b border-[#F1F5F9] px-4 py-4">
                  <textarea
                    value={row.zatAditif}
                    onChange={(e) => setRow(i, "zatAditif", e.target.value)}
                    placeholder="Contoh: Tartrazin (pewarna), Aspartam (pemanis)..."
                    rows={3}
                    className="min-h-[88px] w-full resize-y rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#0E6F40] focus:ring-2 focus:ring-[#0E6F40]/10"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Screen2({ content, answers, setAns }: any) {
  const c = content as any;
  return <div className="mt-5 space-y-5">
    <div><FieldLabel>Nama kelompok / kode kelompok</FieldLabel><Input value={answers.kelompok || ""} onChange={v => setAns("kelompok", v)} placeholder="Contoh: Kelompok 1 / IX-A" /></div>
    {c.peranKelompok && <div><p className="text-sm font-medium text-[#1F2937]">Pembagian peran</p><div className="mt-2 grid gap-3 sm:grid-cols-2">{c.peranKelompok.map((p: string, i: number) => <div key={i}><FieldLabel>{p}</FieldLabel><Input value={answers[`peran_${i}`] || ""} onChange={v => setAns(`peran_${i}`, v)} placeholder="Nama murid" /></div>)}</div></div>}
    {c.bidangJigsaw && <div><p className="text-sm font-medium text-[#1F2937]">Pilih bidang ahli (Jigsaw)</p><div className="mt-2 grid gap-2 sm:grid-cols-2">{c.bidangJigsaw.map((b: any) => <label key={b.kode} className="flex items-center gap-2 rounded-xl border border-[#E5DCD3] p-3 text-sm"><input type="radio" name="jigsaw" checked={answers.jigsaw === b.kode} onChange={() => setAns("jigsaw", b.kode)} /><span><span className="font-semibold">Bidang {b.kode}:</span> {b.nama}</span></label>)}</div></div>}
    {c.kasus && Array.isArray(c.kasus) && c.kasus[0]?.kode && <div><FieldLabel>Pilih kasus kelompok (A/B/C/D)</FieldLabel><div className="mt-2 grid gap-2 sm:grid-cols-2">{c.kasus.map((k: any) => <label key={k.kode} className="flex items-center gap-2 rounded-xl border border-[#E5DCD3] p-3 text-sm"><input type="radio" name="kasus_pilih" checked={answers.kasus_pilih === k.kode} onChange={() => setAns("kasus_pilih", k.kode)} /><span><span className="font-semibold">Kasus {k.kode}</span> — {k.judul}</span></label>)}</div></div>}
    {c.dilema && <div><FieldLabel>Pilih dilema</FieldLabel><div className="mt-2 space-y-2">{c.dilema.map((d: any) => <label key={d.kode} className="flex items-center gap-2 rounded-xl border border-[#E5DCD3] p-3 text-sm"><input type="radio" name="dilema_pilih" checked={answers.dilema_pilih === d.kode} onChange={() => setAns("dilema_pilih", d.kode)} /><span>{d.title}</span></label>)}</div></div>}
    <div><FieldLabel>Rumusan pertanyaan penyelidikan kelompok</FieldLabel><TextArea value={answers.rumusan || ""} onChange={v => setAns("rumusan", v)} placeholder="Tuliskan rumusan pertanyaan kelompok..." /></div>

    {c.tabel1Kolom && <ProductTable answers={answers} setAns={setAns} />}
  </div>;
}

function Screen3({ content, answers, setAns, checkCheckpoint, checkpointOk, checkpointMsg, practicumPause, setPracticumPause, lkpdId }: any) {
  const c = content as any;
  return <div className="mt-5 space-y-5">
    {lkpdId === "lkpd-2" && <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DCEAE6] bg-[#F3FAF8] p-3"><p className="text-sm text-[#1F2937]">Mode praktikum: jeda deteksi idle (sesuai rancangan, maks 15 menit).</p><button onClick={() => setPracticumPause(!practicumPause)} className="inline-flex items-center gap-2 rounded-lg border border-[#B9D8D2] bg-white px-3 py-1.5 text-xs font-medium text-[#1B6463]">{practicumPause ? <><PlayCircle className="size-4" />Lanjutkan Deteksi</> : <><PauseCircle className="size-4" />Sedang Praktikum</>}</button>{practicumPause && <span className="text-xs text-amber-700">Idle dipause</span>}</div>}

    {c.kasus?.komposisi && <div><p className="text-sm font-medium text-[#1F2937]">Kartu Info 1 (ringkas): Golongan & Kode INS</p><p className="mt-1 text-sm text-[#6B7280]">Gunakan referensi INS/golongan untuk mengklasifikasikan temuan pada label produk.</p><div className="mt-2 overflow-x-auto"><table className="w-full text-sm border border-[#E5DCD3]"><thead className="bg-[#FAF8F4]"><tr>{["Golongan", "Contoh Kode/INS", "Fungsi"].map(h => <th key={h} className="border-b border-[#E5DCD3] px-3 py-2 text-left font-medium">{h}</th>)}</tr></thead><tbody>
      {[["Pewarna", "Tartrazin (102), Karamel (150), Biru berlian FCF (133)", "Memberi/menegaskan warna"], ["Pemanis", "Aspartam (951), Siklamat (952), Sukralosa (955), Asesulfam-K (950)", "Memberi rasa manis"], ["Pengawet", "Natrium benzoat (211), Kalium sorbat (202)", "Mencegah kerusakan mikroba"], ["Penguat rasa", "MSG/Mononatrium glutamat (621)", "Memperkuat cita rasa"], ["Pengatur keasaman", "Asam sitrat (330)", "Mengatur keasaman"], ["Antioksidan", "Asam askorbat (300), TBHQ (319)", "Mencegah oksidasi"]].map((r, i) => <tr key={i} className="odd:bg-white even:bg-[#FCFAF7]">{r.map((cell, j) => <td key={j} className="border-b border-[#EFEAE2] px-3 py-2 align-top">{cell}</td>)}</tr>)}
    </tbody></table></div></div>}

    {c.tabel1Kolom && <div><FieldLabel>Tabel 1 — Klasifikasi Zat Aditif (isi minimal 3 baris, pisahkan kolom dengan " | ")</FieldLabel><p className="mb-2 text-xs text-[#6B7280]">Format: Nama Merk | Nama Bahan | Kode INS | Golongan | Fungsi | Alami/Sintetis</p><TextArea rows={6} value={answers.tabel1 || ""} onChange={v => setAns("tabel1", v)} placeholder={"Contoh:\nMinuman Biru Raka | Sukralosa | 955 | Pemanis | Memberi rasa manis | Sintetis\nMinuman Biru Raka | Biru berlian FCF | 133 | Pewarna | Memberi warna biru | Sintetis"} /></div>}

    {c.ujiKunyit && <TurmericTest3D />}

    {c.ujiKunyit && <div className="rounded-xl border border-[#E5DCD3] p-4"><p className="text-sm font-medium text-[#1F2937]">Tabel 2 — Uji Kertas Kunyit</p><p className="mt-1 text-sm text-[#6B7280]">Kontrol negatif: {c.ujiKunyit.kontrolNegatif}. Kontrol positif: {c.ujiKunyit.kontrolPositif}.</p><div className="mt-3 space-y-3"><div><FieldLabel>Hasil kontrol negatif</FieldLabel><Input value={answers.uji_negatif || ""} onChange={v => setAns("uji_negatif", v)} placeholder="Warna/hasil..." /></div><div><FieldLabel>Hasil kontrol positif</FieldLabel><Input value={answers.uji_positif || ""} onChange={v => setAns("uji_positif", v)} placeholder="Warna/hasil..." /></div><div><FieldLabel>Hasil sampel kelompok (warna + interpretasi)</FieldLabel><TextArea value={answers.uji_sampel || ""} onChange={v => setAns("uji_sampel", v)} /></div></div></div>}

    {c.adi && <AdiCalculator answers={answers} setAns={setAns} />}

    {c.tabelRantai && <div><p className="text-sm font-medium text-[#1F2937]">Tabel Rantai Sebab-Akibat (5 tahap)</p><div className="mt-2 space-y-3">{c.tabelRantai.map((t: string, i: number) => <div key={i}><FieldLabel>{i + 1}. {t}</FieldLabel><TextArea value={answers[`rantai_${i}`] || ""} onChange={v => setAns(`rantai_${i}`, v)} rows={2} /></div>)}</div></div>}

    {c.kriteria && <div><p className="text-sm font-medium text-[#1F2937]">Matriks Keputusan (skor 1–3 + alasan wajib)</p><div className="mt-2 overflow-x-auto"><table className="w-full text-sm border border-[#E5DCD3]"><thead className="bg-[#FAF8F4]"><tr><th className="px-3 py-2 text-left border-b border-[#E5DCD3]">Kriteria</th><th className="px-3 py-2 text-left border-b border-[#E5DCD3]">Skor (1-3)</th><th className="px-3 py-2 text-left border-b border-[#E5DCD3]">Alasan (wajib)</th></tr></thead><tbody>{c.kriteria.map((k: string, i: number) => { const skor = Number(answers[`mk_skor_${i}`] || 0); return <tr key={i} className="odd:bg-white even:bg-[#FCFAF7]"><td className="px-3 py-2 border-b border-[#EFEAE2]">{k}</td><td className="px-3 py-2 border-b border-[#EFEAE2]"><select value={answers[`mk_skor_${i}`] || ""} onChange={e => setAns(`mk_skor_${i}`, e.target.value)} className="rounded-lg border border-[#E5DCD3] px-2 py-1"><option value="">-</option><option value="1">1</option><option value="2">2</option><option value="3">3</option></select></td><td className="px-3 py-2 border-b border-[#EFEAE2]"><input value={answers[`mk_alasan_${i}`] || ""} onChange={e => setAns(`mk_alasan_${i}`, e.target.value)} className="w-full rounded-lg border border-[#E5DCD3] px-2 py-1" placeholder="Alasan..." /></td></tr>; })}</tbody></table></div><p className="mt-2 text-sm text-[#1F2937]">Total skor: <span className="font-semibold">{c.kriteria.reduce((acc: number, _: any, i: number) => acc + (Number(answers[`mk_skor_${i}`] || 0) || 0), 0)}</span></p></div>}

    <div><p className="text-sm font-medium text-[#1F2937]">Pertanyaan analisis</p><div className="mt-3 space-y-4">{(c.analisis || ["Tuliskan hasil analisis kelompok berdasarkan data/bukti yang kalian kumpulkan."]).map((q: string, i: number) => <div key={i}><FieldLabel>{i + 1}. {q}</FieldLabel><TextArea value={answers[`analisis_${i}`] || ""} onChange={v => setAns(`analisis_${i}`, v)} rows={3} /></div>)}</div></div>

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
  let products: any[] = [];
  try { const pr = JSON.parse(answers.lkpd1_products || "[]"); if (Array.isArray(pr)) products = pr; } catch {}
  const filled = products.filter((r: any) => r?.namaMerk || r?.komposisi || r?.zatAditif);
  const names = filled.map((r: any) => r.namaMerk).filter(Boolean);
  const zatTexts = filled.map((r: any) => String(r.zatAditif || "")).join(", ");
  const allText = `${zatTexts}\n${answers.tabel1 || ""}`.toLowerCase();
  const syntheticKeywords = ["tartrazin","sunset","karamel","pewarna","msg","mononatrium","natrium benzoat","benzoat","sorbat","aspartam","siklamat","sakarin","sukralosa","asesulfam","nitrit","nitrat","tb hq","tbhq","bht","bha","sintetis"];
  const naturalKeywords = ["gula","garam","kurkumin","daun suji","nanas","karamel alami","asam sitrat","cuka","pektin","lesitin","kitosan","alami"];
  const isSynthetic = syntheticKeywords.some(k => allText.includes(k));
  const isNatural = naturalKeywords.some(k => allText.includes(k));
  const zatCountMatch = (answers.tabel1 || "").trim() ? (answers.tabel1 || "").trim().split(/\n+/).filter(Boolean).length : (zatTexts ? zatTexts.split(",").map((x:string)=>x.trim()).filter(Boolean).length : 0);
  const dominant = allText.includes("pewarna") ? "pewarna" : allText.includes("pemanis") ? "pemanis" : allText.includes("pengawet") ? "pengawet" : allText.includes("penyedap") || allText.includes("msg") ? "penyedap" : "zat aditif";
  return { produk: names.length ? names.join(", ") : "-", total: zatCountMatch, dominant, sintetis: isSynthetic ? (zatTexts || "terdeteksi (lihat Tabel 1)") : "-", alami: isNatural ? "terdeteksi (lihat Tabel 1/label)" : "-", zatList: zatTexts };
}

function Lkpd1Screen4({ answers, setAns }: { answers: Answers; setAns: (k: string, v: string) => void }) {
  const recap = getLkpd1Recap(answers);
  function fillAuto() {
    const updates: Record<string,string> = {};
    if (!answers.simpulan_produk) updates.simpulan_produk = recap.produk !== "-" ? recap.produk : "";
    if (!answers.simpulan_jumlah) updates.simpulan_jumlah = recap.total ? String(recap.total) : "";
    if (!answers.simpulan_golongan) updates.simpulan_golongan = recap.dominant !== "zat aditif" ? recap.dominant : "";
    if (!answers.simpulan_sintetis) updates.simpulan_sintetis = recap.sintetis !== "-" ? recap.sintetis : "";
    if (!answers.simpulan_alami) updates.simpulan_alami = recap.alami !== "-" ? recap.alami : "";
    Object.entries(updates).forEach(([k,val]) => setAns(k,val));
  }
  const v = (k:string) => answers[k] || "";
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
            <input value={v("simpulan_produk")} onChange={(e)=>setAns("simpulan_produk", e.target.value)} placeholder="nama produk" className="mx-1 inline-block w-40 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            ) mengandung
            <input value={v("simpulan_jumlah")} onChange={(e)=>setAns("simpulan_jumlah", e.target.value)} placeholder="jumlah" className="mx-1 inline-block w-20 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            jenis zat aditif. Golongan yang paling banyak ditemukan adalah
            <input value={v("simpulan_golongan")} onChange={(e)=>setAns("simpulan_golongan", e.target.value)} placeholder="golongan" className="mx-1 inline-block w-36 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            , yang berfungsi untuk
            <input value={v("simpulan_fungsi")} onChange={(e)=>setAns("simpulan_fungsi", e.target.value)} placeholder="fungsi" className="mx-1 inline-block w-44 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            . Zat aditif sintetis yang kami temukan antara lain
            <input value={v("simpulan_sintetis")} onChange={(e)=>setAns("simpulan_sintetis", e.target.value)} placeholder="zat sintetis" className="mx-1 inline-block w-52 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            , sedangkan yang alami antara lain
            <input value={v("simpulan_alami")} onChange={(e)=>setAns("simpulan_alami", e.target.value)} placeholder="zat alami" className="mx-1 inline-block w-44 rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            . Berdasarkan temuan ini, kami menyimpulkan bahwa
            <input value={v("simpulan_kesimpulan")} onChange={(e)=>setAns("simpulan_kesimpulan", e.target.value)} placeholder="kesimpulan kelompok" className="mx-1 inline-block w-72 max-w-full rounded-md border border-[#D7E7E2] bg-white px-2 py-1 text-sm outline-none focus:border-[#1B6463]" />
            .&quot;
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
        <p className="text-sm font-semibold text-[#1F2937]">Rekomendasi &amp; Alternatif Jajanan Lebih Aman untuk Produk yang Kalian Selidiki</p>
        <p className="mt-1 text-sm text-[#6B7280]">Berikan saran berbasis bukti untuk konsumen/teman sekolah.</p>
        <textarea
          value={v("rekomendasi_aman")}
          onChange={(e)=>setAns("rekomendasi_aman", e.target.value)}
          rows={4}
          placeholder="Contoh: Pilih produk dengan daftar bahan lebih pendek, batasi konsumsi harian, pilih alternatif alami..."
          className="mt-3 min-h-[100px] w-full resize-y rounded-lg border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none transition focus:border-[#1B6463] focus:ring-2 focus:ring-[#1B6463]/10"
        />
      </div>
    </div>
  );
}

function Screen4({content,answers,setAns}:any){
  const c=content as any;
  if (c.tabel1Kolom) {
    return <div className="mt-5"><Lkpd1Screen4 answers={answers} setAns={setAns} /></div>;
  }
  return <div className="mt-5 space-y-5">
    <div className="rounded-xl bg-[#F7FAF9] border border-[#DCEAE6] p-4"><p className="text-sm text-[#4B5563]">Susun hasil karya kelompok berdasarkan temuan penyelidikan. Gunakan bukti/data, bukan opini saja.</p></div>
    {c.kriteria ? <div><FieldLabel>Keputusan akhir & rencana aksi / skrip penolakan asertif 4 langkah (atau rencana poster edukasi)</FieldLabel><TextArea rows={6} value={answers.hasil_karya||""} onChange={v=>setAns("hasil_karya",v)} placeholder={"Tuliskan:\\n1. Keputusan akhir\\n2. Alasan berbasis bukti\\n3. Langkah aksi / skrip penolakan asertif\\n4. Komitmen pribadi"} /></div>
    : <div><FieldLabel>Simpulan kelompok / laporan hasil karya</FieldLabel><TextArea rows={6} value={answers.hasil_karya||""} onChange={v=>setAns("hasil_karya",v)} placeholder="Tuliskan simpulan/laporan kelompok berdasarkan bukti..." /></div>}
    <div><FieldLabel>Rujukan bukti/data yang dipakai (dari LKPD/tabel/uji/kartu info)</FieldLabel><TextArea value={answers.bukti_rujukan||""} onChange={v=>setAns("bukti_rujukan",v)} /></div>
  </div>;
}

function Screen5({content,answers,setAns,reflection,setReflection,awayCount,awayTotalSec,idleCount}:any){
  const c=content as any;
  const isLkpd1 = !!c.tabel1Kolom;
  const awayMin = (awayTotalSec / 60).toFixed(1);
  return <div className="mt-5 space-y-5">
    <div>
      <h3 className="text-lg font-semibold text-[#1F2937]">{isLkpd1 ? "Perbandingan dengan Dugaan Awal & Refleksi Fokus" : "Evaluasi & Refleksi"}</h3>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
      <p className="text-sm font-semibold text-[#1F2937]">Dugaan Awalku (Dari Layar 1)</p>
      <div className="mt-3 space-y-3">
        {(c.dugaanAwal||[]).map((q:string,i:number)=>(
          <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-3">
            <p className="text-xs font-medium text-[#6B7280]">{i+1}. {q}</p>
            <p className="mt-1 text-sm text-[#374151] whitespace-pre-wrap">{answers[`dugaan_${i}`]||"(belum diisi)"}</p>
          </div>
        ))}
      </div>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-white p-5">
      <p className="text-sm font-semibold text-[#1F2937]">{isLkpd1 ? "Simpulan Akhir & Perubahan Pemahaman (Setelah Penyelidikan)" : "Refleksi Akhir"}</p>
      <div className="mt-3 space-y-4">
        {(c.refleksi||["Apa yang berubah dari pemahamanmu?","Apa langkah nyata yang akan kamu lakukan?"]).map((q:string,i:number)=>(
          <div key={i}>
            <FieldLabel>{q}</FieldLabel>
            <TextArea value={answers[`refleksi_${i}`]||""} onChange={v=>setAns(`refleksi_${i}`,v)} placeholder="Tulis jawabanmu..." />
          </div>
        ))}
      </div>
    </div>

    <div className="rounded-2xl border border-[#DCEAE6] bg-[#F3FAF8] p-5">
      <p className="text-sm font-semibold text-[#1F2937]">Langkah 1: Refleksi Fokus Mandiri (Nilai Dirimu Terlebih Dahulu)</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <div>
          <FieldLabel>Skor Fokusku Hari Ini (1 = Sangat Terdistraksi, 5 = Sangat Fokus)</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {[1,2,3,4,5].map(n=>(
              <button key={n} type="button" onClick={()=>setReflection({...reflection,fokus:String(n)})} className={`min-w-[44px] rounded-lg border px-3 py-2 text-sm font-medium ${reflection.fokus===String(n)?"bg-[#1B6463] text-white border-[#1B6463]":"bg-white border-[#D7E7E2] text-[#374151] hover:bg-[#F7FAF9]"}`}>
                Skor {n}
              </button>
            ))}
          </div>
        </div>
        <div>
          <FieldLabel>Sumber Gangguan Utama</FieldLabel>
          <select value={reflection.gangguan} onChange={e=>setReflection({...reflection,gangguan:e.target.value})} className="w-full rounded-xl border border-[#D7E7E2] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#1B6463]">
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
        <TextArea value={reflection.note} onChange={(v:string)=>setReflection({...reflection,note:v})} placeholder="Apa yang akan kamu perbaiki pada sesi berikutnya?" rows={2} />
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
