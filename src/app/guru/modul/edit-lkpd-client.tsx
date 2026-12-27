"use client";

import * as React from "react";
import { LoaderCircle, Save, RotateCcw, AlertTriangle } from "lucide-react";
import { getEditorContentAction, restoreDefaultContentAction, saveEditorContentAction } from "./content-actions";

type LkpdKey = "lkpd-1" | "lkpd-2" | "lkpd-3" | "lkpd-4";

const TABS: { key: LkpdKey; label: string }[] = [
  { key: "lkpd-1", label: "LKPD 1" },
  { key: "lkpd-2", label: "LKPD 2" },
  { key: "lkpd-3", label: "LKPD 3" },
  { key: "lkpd-4", label: "LKPD 4" },
];

function deepClone<T>(v: T): T { return JSON.parse(JSON.stringify(v)); }

function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-[#6B7280]">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#14573A]" />
    </label>
  );
}
function TextArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-[#6B7280]">{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#14573A]" />
    </label>
  );
}
function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-[20px] border border-[#E7E2D9] bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-[#1F2937]">{title}</h3>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export default function EditLkpdClient() {
  const [tab, setTab] = React.useState<LkpdKey>("lkpd-1");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [activeVersion, setActiveVersion] = React.useState<number>(0);
  const [payload, setPayload] = React.useState<any>(null);
  const [dirty, setDirty] = React.useState(false);

  const load = React.useCallback(async (key: LkpdKey) => {
    setLoading(true);
    setNotice(null);
    try {
      const res = await getEditorContentAction("lkpd", key);
      setPayload(deepClone(res.payload));
      setActiveVersion(res.activeVersion);
      setDirty(false);
    } catch (e: any) {
      setNotice({ type: "err", text: e?.message || "Gagal memuat konten." });
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => { void load(tab); }, [tab, load]);

  React.useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  function mutate(mut: (draft: any) => void) {
    setPayload((prev: any) => {
      const next = deepClone(prev);
      mut(next);
      return next;
    });
    setDirty(true);
  }

  async function onSave() {
    if (!payload) return;
    if (!confirm(`Simpan perubahan sebagai versi baru? (Versi aktif sekarang: v${activeVersion})`)) return;
    setSaving(true); setNotice(null);
    try {
      const res = await saveEditorContentAction({ kind: "lkpd", key: tab, payload });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setNotice({ type: "ok", text: `Tersimpan sebagai versi ${res.version}.` });
      await load(tab);
    } finally { setSaving(false); }
  }

  async function onRestore() {
    if (!confirm("Kembalikan ke isi bawaan (versi 0)? Versi lain tetap tersimpan, tapi versi 0 yang akan aktif.")) return;
    setSaving(true); setNotice(null);
    try {
      const res = await restoreDefaultContentAction({ kind: "lkpd", key: tab });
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

  const meta = payload?.meta;
  const screens = Array.isArray(payload?.screens) ? payload.screens : [];

  return (
    <div className="space-y-6 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">EDIT ISI LKPD</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Ubah teks dan pertanyaan LKPD yang tampil di dashboard murid. Bagian interaktif (botol 3D, uji kunyit, kalkulator ADI, tabel isian) tidak berubah dari sini.</p>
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

      {notice ? (
        <div className={`rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>{notice.text}</div>
      ) : null}

      {loading || !payload ? (
        <div className="rounded-[20px] border border-[#E7E2D9] bg-white p-10 text-center text-sm text-[#6B7280]"><LoaderCircle className="mx-auto mb-2 size-5 animate-spin" />Memuat konten...</div>
      ) : (
        <>
          <Card title="Judul & waktu">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Judul LKPD" value={meta?.title ?? ""} onChange={(v) => mutate((d) => { d.meta.title = v; })} />
              <Input label="Subjudul" value={meta?.subtitle ?? ""} onChange={(v) => mutate((d) => { d.meta.subtitle = v; })} />
              <Input label="Tema" value={meta?.theme ?? ""} onChange={(v) => mutate((d) => { d.meta.theme = v; })} />
              <Input label="Durasi (teks)" value={meta?.duration ?? ""} onChange={(v) => mutate((d) => { d.meta.duration = v; })} />
            </div>
            <TextArea label="Tujuan pembelajaran" value={meta?.tujuan ?? ""} onChange={(v) => mutate((d) => { d.meta.tujuan = v; })} rows={2} />
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#6B7280]">Waktu per layar (menit)</p>
              {screens.map((s: any, i: number) => (
                <div key={s.id ?? i} className="grid gap-3 sm:grid-cols-[1fr_1fr_120px]">
                  <Input label={`Label layar ${i}`} value={s.label ?? ""} onChange={(v) => mutate((d) => { d.screens[i].label = v; })} />
                  <Input label={`Judul layar ${i}`} value={s.title ?? ""} onChange={(v) => mutate((d) => { d.screens[i].title = v; })} />
                  <Input label="Menit" value={String(s.durationMin ?? "")} onChange={(v) => mutate((d) => { const n = Number(v); d.screens[i].durationMin = Number.isFinite(n) ? n : 0; })} />
                </div>
              ))}
              <p className="text-xs text-[#6B7280]">Total menit: <span className="font-semibold text-[#1F2937]">{screens.reduce((a: number, s: any) => a + (Number(s.durationMin) || 0), 0)}</span></p>
            </div>
          </Card>

          {/* Layar 0 Persiapan */}
          <Card title="Layar 0 — Persiapan">
            {(payload.persiapan?.checklist ?? []).map((item: string, i: number) => (
              <Input key={i} label={`Checklist ${i + 1}`} value={item} onChange={(v) => mutate((d) => { d.persiapan.checklist[i] = v; })} />
            ))}
          </Card>

          {/* Layar 1 Masalah */}
          <Card title="Layar 1 — Masalah (Kasus / Dugaan / Checkpoint 1)">
            {payload.kasus && !Array.isArray(payload.kasus) ? (
              <>
                <Input label="Judul kasus" value={payload.kasus.title ?? ""} onChange={(v) => mutate((d) => { d.kasus.title = v; })} />
                <TextArea label="Narasi kasus" value={payload.kasus.narasi ?? ""} onChange={(v) => mutate((d) => { d.kasus.narasi = v; })} rows={4} />
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#6B7280]">Komposisi (tiap baris)</p>
                  {(payload.kasus.komposisi ?? []).map((k: string, i: number) => (
                    <Input key={i} label={`Komposisi ${i + 1}`} value={k} onChange={(v) => mutate((d) => { d.kasus.komposisi[i] = v; })} />
                  ))}
                </div>
              </>
            ) : null}

            {Array.isArray(payload.kasus) ? (
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#6B7280]">Daftar kasus</p>
                {payload.kasus.map((k: any, i: number) => (
                  <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-4 space-y-3">
                    <Input label={`Kasus ${i + 1} - Judul`} value={k.title ?? k.judul ?? ""} onChange={(v) => mutate((d) => { if ('title' in d.kasus[i]) d.kasus[i].title = v; if ('judul' in d.kasus[i]) d.kasus[i].judul = v; })} />
                    <TextArea label={`Kasus ${i + 1} - Deskripsi`} value={k.deskripsi ?? ""} onChange={(v) => mutate((d) => { d.kasus[i].deskripsi = v; })} rows={2} />
                    {"fokus" in (k || {}) ? <Input label={`Kasus ${i + 1} - Fokus`} value={k.fokus ?? ""} onChange={(v) => mutate((d) => { d.kasus[i].fokus = v; })} /> : null}
                    {"luaran" in (k || {}) ? <Input label={`Kasus ${i + 1} - Luaran`} value={k.luaran ?? ""} onChange={(v) => mutate((d) => { d.kasus[i].luaran = v; })} /> : null}
                  </div>
                ))}
              </div>
            ) : null}

            {Array.isArray(payload.dilema) ? (
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#6B7280]">Dilema</p>
                {payload.dilema.map((k: any, i: number) => (
                  <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-4 space-y-3">
                    <Input label={`Dilema ${i + 1} - Judul`} value={k.title ?? ""} onChange={(v) => mutate((d) => { d.dilema[i].title = v; })} />
                    <TextArea label={`Dilema ${i + 1} - Deskripsi`} value={k.deskripsi ?? ""} onChange={(v) => mutate((d) => { d.dilema[i].deskripsi = v; })} rows={2} />
                    <Input label={`Dilema ${i + 1} - Luaran`} value={k.luaran ?? ""} onChange={(v) => mutate((d) => { d.dilema[i].luaran = v; })} />
                  </div>
                ))}
              </div>
            ) : null}

            <div className="space-y-3">
              <p className="text-xs font-medium text-[#6B7280]">Pertanyaan dugaan awal</p>
              {(payload.dugaanAwal ?? []).map((q: string, i: number) => (
                <TextArea key={i} label={`Dugaan ${i + 1}`} value={q} onChange={(v) => mutate((d) => { d.dugaanAwal[i] = v; })} rows={2} />
              ))}
            </div>

            {payload.checkpoint1 ? (
              <div className="space-y-3 rounded-xl border border-[#F0D9A8] bg-[#FFF9ED] p-4">
                <p className="text-xs font-semibold text-[#92400E]">Checkpoint 1 (ID: {payload.checkpoint1.id})</p>
                <TextArea label="Pertanyaan checkpoint 1" value={payload.checkpoint1.prompt ?? ""} onChange={(v) => mutate((d) => { d.checkpoint1.prompt = v; })} rows={2} />
                {(payload.checkpoint1.options ?? []).map((o: any, i: number) => (
                  <Input key={i} label={`Opsi ${o.key ?? i}`} value={o.text ?? ""} onChange={(v) => mutate((d) => { d.checkpoint1.options[i].text = v; })} />
                ))}
                <Input label="Kunci jawaban (key)" value={payload.checkpoint1.answer ?? ""} onChange={(v) => mutate((d) => { d.checkpoint1.answer = v; })} />
                <TextArea label="Feedback jika salah" value={payload.checkpoint1.feedbackWrong ?? ""} onChange={(v) => mutate((d) => { d.checkpoint1.feedbackWrong = v; })} rows={2} />
              </div>
            ) : null}
          </Card>

          {/* Layar 2 */}
          <Card title="Layar 2 — Rencana / Organisasi">
            {Array.isArray(payload.peranKelompok) ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B7280]">Peran kelompok</p>
                {payload.peranKelompok.map((p: string, i: number) => (
                  <Input key={i} label={`Peran ${i + 1}`} value={p} onChange={(v) => mutate((d) => { d.peranKelompok[i] = v; })} />
                ))}
              </div>
            ) : <p className="text-sm text-[#6B7280]">Tidak ada daftar peran khusus di konten LKPD ini (menggunakan UI generik).</p>}
            {Array.isArray(payload.bidangJigsaw) ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B7280]">Bidang Jigsaw</p>
                {payload.bidangJigsaw.map((b: any, i: number) => (
                  <div key={i} className="grid gap-3 sm:grid-cols-[100px_1fr]">
                    <Input label={`Kode ${i + 1}`} value={b.kode ?? ""} onChange={(v) => mutate((d) => { d.bidangJigsaw[i].kode = v; })} />
                    <Input label={`Nama bidang ${i + 1}`} value={b.nama ?? ""} onChange={(v) => mutate((d) => { d.bidangJigsaw[i].nama = v; })} />
                  </div>
                ))}
              </div>
            ) : null}
          </Card>

          {/* Layar 3 */}
          <Card title="Layar 3 — Selidiki / Analisis">
            {Array.isArray(payload.tabel1Kolom) ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B7280]">Kolom Tabel 1</p>
                {payload.tabel1Kolom.map((k: string, i: number) => (
                  <Input key={i} label={`Kolom ${i + 1}`} value={k} onChange={(v) => mutate((d) => { d.tabel1Kolom[i] = v; })} />
                ))}
              </div>
            ) : null}
            {Array.isArray(payload.golonganZatAditif) ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B7280]">Golongan zat aditif</p>
                {payload.golonganZatAditif.map((g: string, i: number) => (
                  <Input key={i} label={`Golongan ${i + 1}`} value={g} onChange={(v) => mutate((d) => { d.golonganZatAditif[i] = v; })} />
                ))}
              </div>
            ) : null}
            {Array.isArray(payload.analisis) ? (
              <div className="space-y-4">
                <p className="text-xs font-medium text-[#6B7280]">Pertanyaan analisis</p>
                {payload.analisis.map((a: any, i: number) => {
                  if (typeof a === "string") return <TextArea key={i} label={`Analisis ${i + 1}`} value={a} onChange={(v) => mutate((d) => { d.analisis[i] = v; })} />;
                  return (
                    <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-4 space-y-3">
                      <TextArea label={`Analisis ${i + 1} - Pertanyaan`} value={a.q ?? ""} onChange={(v) => mutate((d) => { d.analisis[i].q = v; })} rows={2} />
                      <Input label={`Analisis ${i + 1} - Placeholder`} value={a.placeholder ?? ""} onChange={(v) => mutate((d) => { d.analisis[i].placeholder = v; })} />
                      {"alasanPlaceholder" in a ? <Input label={`Analisis ${i + 1} - Placeholder alasan`} value={a.alasanPlaceholder ?? ""} onChange={(v) => mutate((d) => { d.analisis[i].alasanPlaceholder = v; })} /> : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
            {payload.ujiKunyit ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Kontrol negatif (uji kunyit)" value={payload.ujiKunyit.kontrolNegatif ?? ""} onChange={(v) => mutate((d) => { d.ujiKunyit.kontrolNegatif = v; })} />
                <Input label="Kontrol positif (uji kunyit)" value={payload.ujiKunyit.kontrolPositif ?? ""} onChange={(v) => mutate((d) => { d.ujiKunyit.kontrolPositif = v; })} />
              </div>
            ) : null}
            {Array.isArray(payload.tabelRantai) ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B7280]">Tahap tabel rantai</p>
                {payload.tabelRantai.map((t: string, i: number) => (
                  <Input key={i} label={`Tahap ${i + 1}`} value={t} onChange={(v) => mutate((d) => { d.tabelRantai[i] = v; })} />
                ))}
              </div>
            ) : null}
            {Array.isArray(payload.kriteria) ? (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#6B7280]">Kriteria matriks keputusan</p>
                {payload.kriteria.map((k: string, i: number) => (
                  <Input key={i} label={`Kriteria ${i + 1}`} value={k} onChange={(v) => mutate((d) => { d.kriteria[i] = v; })} />
                ))}
              </div>
            ) : null}
            {payload.checkpoint2 ? (
              <div className="space-y-3 rounded-xl border border-[#F0D9A8] bg-[#FFF9ED] p-4">
                <p className="text-xs font-semibold text-[#92400E]">Checkpoint 2 (ID: {payload.checkpoint2.id})</p>
                <TextArea label="Pertanyaan checkpoint 2" value={payload.checkpoint2.prompt ?? ""} onChange={(v) => mutate((d) => { d.checkpoint2.prompt = v; })} rows={2} />
                {(payload.checkpoint2.options ?? []).map((o: any, i: number) => (
                  <Input key={i} label={`Opsi ${o.key ?? i}`} value={o.text ?? ""} onChange={(v) => mutate((d) => { d.checkpoint2.options[i].text = v; })} />
                ))}
                <Input label="Kunci jawaban (key)" value={payload.checkpoint2.answer ?? ""} onChange={(v) => mutate((d) => { d.checkpoint2.answer = v; })} />
                <TextArea label="Feedback jika salah" value={payload.checkpoint2.feedbackWrong ?? ""} onChange={(v) => mutate((d) => { d.checkpoint2.feedbackWrong = v; })} rows={2} />
              </div>
            ) : null}
          </Card>

          {/* Layar 5 Refleksi */}
          <Card title="Layar 5 — Evaluasi / Refleksi">
            {Array.isArray(payload.refleksi) ? (
              <div className="space-y-4">
                {payload.refleksi.map((r: any, i: number) => {
                  if (typeof r === "string") return <TextArea key={i} label={`Refleksi ${i + 1}`} value={r} onChange={(v) => mutate((d) => { d.refleksi[i] = v; })} />;
                  return (
                    <div key={i} className="rounded-xl border border-[#EFEAE2] bg-[#FCFBF8] p-4 space-y-3">
                      <TextArea label={`Refleksi ${i + 1} - Pertanyaan`} value={r.q ?? ""} onChange={(v) => mutate((d) => { d.refleksi[i].q = v; })} rows={2} />
                      <TextArea label={`Refleksi ${i + 1} - Placeholder`} value={r.placeholder ?? ""} onChange={(v) => mutate((d) => { d.refleksi[i].placeholder = v; })} rows={2} />
                      {"guide" in r ? <TextArea label={`Refleksi ${i + 1} - Panduan`} value={r.guide ?? ""} onChange={(v) => mutate((d) => { d.refleksi[i].guide = v; })} rows={2} /> : null}
                    </div>
                  );
                })}
              </div>
            ) : <p className="text-sm text-[#6B7280]">LKPD ini menggunakan template refleksi generik di player (tanpa daftar refleksi khusus di konten).</p>}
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
