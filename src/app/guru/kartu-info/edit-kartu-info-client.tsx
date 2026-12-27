"use client";

import * as React from "react";
import { LoaderCircle, Save, RotateCcw, AlertTriangle } from "lucide-react";
import { getEditorContentAction, restoreDefaultContentAction, saveEditorContentAction } from "@/app/guru/modul/content-actions";

type LkpdKey = "lkpd-1" | "lkpd-2" | "lkpd-3" | "lkpd-4";
const TABS: { key: LkpdKey; label: string }[] = [
  { key: "lkpd-1", label: "LKPD 1" },
  { key: "lkpd-2", label: "LKPD 2" },
  { key: "lkpd-3", label: "LKPD 3" },
  { key: "lkpd-4", label: "LKPD 4" },
];

function deepClone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }
function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (<label className="block"><span className="mb-1 block text-xs font-medium text-[#6B7280]">{label}</span><input value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#14573A]" /></label>);
}
function TextArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (<label className="block"><span className="mb-1 block text-xs font-medium text-[#6B7280]">{label}</span><textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#14573A]" /></label>);
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (<section className="rounded-[20px] border border-[#E7E2D9] bg-white p-5 shadow-sm"><h3 className="text-sm font-semibold text-[#1F2937]">{title}</h3><div className="mt-4 space-y-4">{children}</div></section>);
}

export default function EditKartuInfoClient() {
  const [tab, setTab] = React.useState<LkpdKey>("lkpd-1");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [activeVersion, setActiveVersion] = React.useState<number>(0);
  const [payload, setPayload] = React.useState<any>(null);
  const [dirty, setDirty] = React.useState(false);

  const load = React.useCallback(async (key: LkpdKey) => {
    setLoading(true); setNotice(null);
    try {
      const res = await getEditorContentAction("kartu_info", key);
      setPayload(deepClone(res.payload));
      setActiveVersion(res.activeVersion);
      setDirty(false);
    } catch (e: any) {
      setNotice({ type: "err", text: e?.message || "Gagal memuat konten." });
    } finally { setLoading(false); }
  }, []);

  React.useEffect(() => { void load(tab); }, [tab, load]);
  React.useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => { if (!dirty) return; e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function mutate(mut: (draft: any) => void) {
    setPayload((prev: any) => { const next = deepClone(prev); mut(next); return next; });
    setDirty(true);
  }

  async function onSave() {
    if (!payload) return;
    if (!confirm(`Simpan perubahan Kartu Info sebagai versi baru? (Versi aktif sekarang: v${activeVersion})`)) return;
    setSaving(true); setNotice(null);
    try {
      const res = await saveEditorContentAction({ kind: "kartu_info", key: tab, payload });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setNotice({ type: "ok", text: `Tersimpan sebagai versi ${res.version}.` });
      await load(tab);
    } finally { setSaving(false); }
  }
  async function onRestore() {
    if (!confirm("Kembalikan Kartu Info ke isi bawaan (versi 0)?")) return;
    setSaving(true); setNotice(null);
    try {
      const res = await restoreDefaultContentAction({ kind: "kartu_info", key: tab });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setNotice({ type: "ok", text: "Berhasil mengembalikan ke isi bawaan (versi 0)." });
      await load(tab);
    } finally { setSaving(false); }
  }
  function switchTab(next: LkpdKey) {
    if (next === tab) return;
    if (dirty && !confirm("Ada perubahan belum disimpan. Pindah tab tanpa menyimpan?")) return;
    setTab(next);
  }

  return (
    <div className="space-y-6 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">EDIT KARTU INFO</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Ubah isi Kartu Info yang tampil di dashboard murid. Semua teks awal diambil dari kode (versi 0) tanpa perubahan.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button key={t.key} type="button" onClick={() => switchTab(t.key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold border ${tab === t.key ? "bg-[#14573A] text-white border-[#14573A]" : "bg-white text-[#6B7280] border-[#E7E2D9] hover:bg-[#F4F5F4]"}`}>
            {t.label}
          </button>
        ))}
        <span className="ml-auto inline-flex items-center rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#14573A] border border-[#CFE8D8]">
          {activeVersion === 0 ? "Isi bawaan (versi 0)" : `Versi aktif: v${activeVersion}`}
        </span>
        {dirty ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 border border-amber-200"><AlertTriangle className="size-3.5" /> Belum disimpan</span> : null}
      </div>

      {notice ? <div className={`rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{notice.text}</div> : null}

      {loading || !payload ? (
        <div className="rounded-[20px] border border-[#E7E2D9] bg-white p-10 text-center text-sm text-[#6B7280]"><LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />Memuat konten...</div>
      ) : (
        <>
          <Card title="Video Edukasi">
            <Input label="Judul video" value={payload.videoTitle ?? ""} onChange={(v) => mutate((d) => { d.videoTitle = v; })} />
            <Input label="URL embed video (YouTube embed)" value={payload.videoEmbed ?? ""} onChange={(v) => mutate((d) => { d.videoEmbed = v; })} />
            <TextArea label="Catatan video" value={payload.videoNote ?? ""} onChange={(v) => mutate((d) => { d.videoNote = v; })} rows={2} />
          </Card>

          <Card title="Infografis">
            <Input label="Judul infografis" value={payload.infographicTitle ?? ""} onChange={(v) => mutate((d) => { d.infographicTitle = v; })} />
            <Input label="Path gambar infografis" value={payload.infographicImage ?? ""} onChange={(v) => mutate((d) => { d.infographicImage = v; })} />
            <Input label="Alt text gambar" value={payload.infographicAlt ?? ""} onChange={(v) => mutate((d) => { d.infographicAlt = v; })} />
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#6B7280]">Poin infografis</p>
              {(payload.infographicPoints ?? []).map((p: string, i: number) => (
                <TextArea key={i} label={`Poin ${i + 1}`} value={p} onChange={(v) => mutate((d) => { d.infographicPoints[i] = v; })} rows={2} />
              ))}
            </div>
          </Card>

          <Card title="Sumber Resmi">
            {(payload.sources ?? []).map((s: any, i: number) => (
              <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-4 space-y-3">
                <p className="text-xs font-semibold text-[#6B7280]">Sumber {i + 1}</p>
                <Input label="Organisasi" value={s.org ?? ""} onChange={(v) => mutate((d) => { d.sources[i].org = v; })} />
                <Input label="Judul" value={s.title ?? ""} onChange={(v) => mutate((d) => { d.sources[i].title = v; })} />
                <TextArea label="Ringkasan" value={s.summary ?? ""} onChange={(v) => mutate((d) => { d.sources[i].summary = v; })} rows={2} />
                <Input label="URL" value={s.url ?? ""} onChange={(v) => mutate((d) => { d.sources[i].url = v; })} />
              </div>
            ))}
          </Card>
        </>
      )}

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#E7E2D9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button type="button" onClick={onRestore} disabled={saving || loading} className="inline-flex items-center gap-2 rounded-full border border-[#E7E2D9] bg-white px-4 py-2 text-sm font-semibold text-[#6B7280] hover:bg-[#FAF8F4] disabled:opacity-60">
            <RotateCcw className="size-4" /> Kembalikan ke isi bawaan
          </button>
          <button type="button" onClick={onSave} disabled={saving || loading || !dirty} className="inline-flex items-center gap-2 rounded-full bg-[#14573A] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0f452e] disabled:opacity-60">
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />} Simpan sebagai versi baru
          </button>
        </div>
      </div>
    </div>
  );
}
