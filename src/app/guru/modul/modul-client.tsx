"use client";

import * as React from "react";
import { FileText, Link2, PlayCircle, Plus, Trash2, Upload, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { addTextResourceAction, addYoutubeResourceAction, createModuleAction, deleteModuleAction, deleteResourceAction, updateModuleStatusAction } from "./actions";

export type ResourceRow = {
  id: string;
  title: string;
  kind: string;
  storagePath: string | null;
  fileName: string | null;
};

export type ModuleRow = {
  id: string;
  title: string;
  description: string | null;
  status: string;
  createdAt: string;
  resourceCount: number;
  assessmentCount: number;
  resources: ResourceRow[];
};

function kindLabel(kind: string) {
  if (kind === "youtube") return "YouTube";
  if (kind === "pdf") return "PDF";
  if (kind === "ppt" || kind === "pptx") return "PPT";
  return kind.toUpperCase();
}

export default function ModulClient({ initialModules, dbError }: { initialModules: ModuleRow[]; dbError: string | null }) {
  const router = useRouter();
  const [modules, setModules] = React.useState(initialModules);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  // per-module forms
  const [yt, setYt] = React.useState<Record<string, { title: string; url: string }>>({});
  const [fileTitle, setFileTitle] = React.useState<Record<string, string>>({});
  const [fileBusy, setFileBusy] = React.useState<string | null>(null);
  const [textForm, setTextForm] = React.useState<Record<string, { title: string; content: string }>>({});
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  React.useEffect(() => { setModules(initialModules); }, [initialModules]);

  async function createModule(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setNotice(null);
    try {
      const res = await createModuleAction({ title, description });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setTitle(""); setDescription("");
      setNotice({ type: "ok", text: "Modul berhasil dibuat." });
      router.refresh();
    } finally { setBusy(false); }
  }

  async function addYoutube(moduleId: string) {
    const form = yt[moduleId] ?? { title: "", url: "" };
    setBusy(true); setNotice(null);
    try {
      const res = await addYoutubeResourceAction({ moduleId, title: form.title, url: form.url });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setYt((p) => ({ ...p, [moduleId]: { title: "", url: "" } }));
      setNotice({ type: "ok", text: "Link YouTube berhasil ditambahkan." });
      router.refresh();
    } finally { setBusy(false); }
  }

  async function addText(moduleId: string) {
    const form = textForm[moduleId] ?? { title: "", content: "" };
    setBusy(true); setNotice(null);
    try {
      const res = await addTextResourceAction({ moduleId, title: form.title, content: form.content });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      setTextForm((p) => ({ ...p, [moduleId]: { title: "", content: "" } }));
      setNotice({ type: "ok", text: "Materi teks berhasil ditambahkan." });
      router.refresh();
    } finally { setBusy(false); }
  }

  async function uploadFile(moduleId: string, file: File | null) {
    if (!file) return;
    const t = (fileTitle[moduleId] ?? "").trim() || file.name.replace(/\.[^.]+$/, "");
    setFileBusy(moduleId); setNotice(null);
    try {
      const fd = new FormData();
      fd.append("moduleId", moduleId);
      fd.append("title", t);
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) { setNotice({ type: "err", text: data?.error || "Gagal upload file." }); return; }
      setFileTitle((p) => ({ ...p, [moduleId]: "" }));
      setNotice({ type: "ok", text: "File materi berhasil diupload." });
      router.refresh();
    } finally { setFileBusy(null); }
  }

  async function removeResource(id: string) {
    if (!confirm("Hapus materi ini?")) return;
    setDeletingId(id);
    try {
      const res = await deleteResourceAction({ id });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      router.refresh();
    } finally { setDeletingId(null); }
  }

  async function removeModule(id: string) {
    if (!confirm("Hapus modul ini beserta materinya?")) return;
    setDeletingId(id);
    try {
      const res = await deleteModuleAction({ id });
      if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
      router.refresh();
    } finally { setDeletingId(null); }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2937]">Modul & Materi</h1>
        <p className="mt-1 text-sm text-[#6B7280]">Buat modul pembelajaran dan tambahkan materi (YouTube, PDF, PPT).</p>
      </div>

      {dbError ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{dbError}</div> : null}
      {notice ? (
        <div className={`rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {notice.text}
        </div>
      ) : null}

      <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-[#1F2937]">Buat Modul Baru</h2>
        <form onSubmit={createModule} className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Judul modul</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Sistem Pencernaan Manusia" className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]" />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-medium text-[#6B7280]">Deskripsi (opsional)</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ringkasan modul..." rows={2} className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-60">
              {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />} {busy ? "Menyimpan..." : "Buat Modul"}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#1F2937]">Daftar Modul ({modules.length})</h2>
        </div>

        {modules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8D2C9] bg-white px-6 py-10 text-center text-sm text-[#6B7280]">
            Belum ada modul. Buat modul pertama di atas.
          </div>
        ) : (
          modules.map((m) => {
            const y = yt[m.id] ?? { title: "", url: "" };
            return (
              <div key={m.id} className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-[#1F2937]">{m.title}</h3>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${m.status === "published" ? "bg-[#EAF8EF] text-[#1F994D]" : "bg-[#F3EFE6] text-[#6B7280]"}`}>
                        {m.status === "published" ? "Published" : "Draft"}
                      </span>
                    </div>
                    {m.description ? <p className="mt-1 text-sm text-[#6B7280]">{m.description}</p> : null}
                    <p className="mt-2 text-xs text-[#8A9490]">{m.resourceCount} materi · {m.assessmentCount} assessment</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        const res = await updateModuleStatusAction({ id: m.id, status: e.target.value });
                        if (!res.ok) { setNotice({ type: "err", text: res.error }); return; }
                        router.refresh();
                      }}
                      className="rounded-lg border border-[#E7E2D9] bg-white px-2 py-1.5 text-xs text-[#1F2937]"
                      aria-label="Status modul"
                    >
                      <option value="draft">Draft (disembunyikan)</option>
                      <option value="published">Published (tampil ke murid)</option>
                    </select>
                    <button type="button" disabled={deletingId===m.id} onClick={() => removeModule(m.id)} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-[#DC1E4C] hover:bg-red-50 disabled:opacity-60">
                      {deletingId===m.id ? <LoaderCircle className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />} {deletingId===m.id ? "Menghapus..." : "Hapus modul"}
                    </button>
                  </div>
                </div>

                <div className="mt-4 border-t border-[#EFEAE2] pt-4">
                  <p className="mb-3 text-sm font-medium text-[#1F2937]">Materi</p>
                  {m.resources.length === 0 ? (
                    <p className="text-sm text-[#8A9490]">Belum ada materi.</p>
                  ) : (
                    <ul className="space-y-2">
                      {m.resources.map((r) => (
                        <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#EFEAE2] bg-[#FAF8F4] px-3 py-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#0F766E] border border-[#E7E2D9]">
                              {r.kind === "youtube" ? <PlayCircle className="size-4" /> : r.kind === "pdf" ? <FileText className="size-4" /> : <FileText className="size-4" />}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#1F2937]">{r.title}</p>
                              <p className="text-[11px] text-[#8A9490]">{kindLabel(r.kind)}{r.fileName ? ` · ${r.fileName}` : ""}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {r.storagePath ? (
                              <a href={r.storagePath} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#316DE1] hover:bg-blue-50">
                                <Link2 className="size-3.5" /> Buka
                              </a>
                            ) : null}
                            <button type="button" disabled={deletingId===r.id} onClick={() => removeResource(r.id)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[#DC1E4C] hover:bg-red-50 disabled:opacity-60">{deletingId===r.id ? <LoaderCircle className="size-3.5 animate-spin" /> : null}{deletingId===r.id ? "Menghapus..." : "Hapus"}</button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-4 grid gap-4 border-t border-[#EFEAE2] pt-4 lg:grid-cols-3">
                  <div className="rounded-xl bg-[#FAF8F4] p-4">
                    <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[#1F2937]"><PlayCircle className="size-4 text-[#DC1E4C]" /> Tambah link YouTube</p>
                    <div className="space-y-2">
                      <input value={y.title} onChange={(e) => setYt((p) => ({ ...p, [m.id]: { ...y, title: e.target.value } }))} placeholder="Judul video" className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0F766E]" />
                      <input value={y.url} onChange={(e) => setYt((p) => ({ ...p, [m.id]: { ...y, url: e.target.value } }))} placeholder="https://www.youtube.com/watch?v=..." className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0F766E]" />
                      <button type="button" disabled={busy} onClick={() => addYoutube(m.id)} className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#E7E2D9] px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#F7F2E9] disabled:opacity-60">
                        {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} {busy ? "Menyimpan..." : "Tambah Link"}
                      </button>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#FAF8F4] p-4">
                    <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[#1F2937]"><Upload className="size-4 text-[#0F766E]" /> Upload PDF / PPT</p>
                    <div className="space-y-2">
                      <input value={fileTitle[m.id] ?? ""} onChange={(e) => setFileTitle((p) => ({ ...p, [m.id]: e.target.value }))} placeholder="Judul materi (opsional, default nama file)" className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0F766E]" />
                      <input type="file" accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation" onChange={(e) => { const f = e.target.files?.[0] ?? null; void uploadFile(m.id, f); e.currentTarget.value = ""; }} disabled={fileBusy === m.id} className="block w-full text-sm text-[#6B7280] file:mr-3 file:rounded-lg file:border file:border-[#E7E2D9] file:bg-white file:px-3 file:py-2 file:text-xs file:font-medium file:text-[#1F2937] hover:file:bg-[#F7F2E9]" />
                      <p className="text-[11px] text-[#8A9490] inline-flex items-center gap-1.5">{fileBusy === m.id ? <><LoaderCircle className="size-3.5 animate-spin" /> Mengupload...</> : "Maks 10MB. Format: PDF, PPT, PPTX."}</p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#FAF8F4] p-4">
                    <p className="mb-3 flex items-center gap-2 text-sm font-medium text-[#1F2937]"><FileText className="size-4 text-[#316DE1]" /> Tambah Materi Teks</p>
                    <div className="space-y-2">
                      <input value={(textForm[m.id]?.title) ?? ""} onChange={(e) => setTextForm((p) => ({ ...p, [m.id]: { ...(p[m.id] ?? { title: "", content: "" }), title: e.target.value } }))} placeholder="Judul materi teks" className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0F766E]" />
                      <textarea value={(textForm[m.id]?.content) ?? ""} onChange={(e) => setTextForm((p) => ({ ...p, [m.id]: { ...(p[m.id] ?? { title: "", content: "" }), content: e.target.value } }))} placeholder="Tulis materi/catatan..." rows={3} className="w-full rounded-lg border border-[#E7E2D9] bg-white px-3 py-2 text-sm outline-none focus:border-[#0F766E]" />
                      <button type="button" disabled={busy} onClick={() => addText(m.id)} className="inline-flex items-center gap-2 rounded-lg bg-white border border-[#E7E2D9] px-3 py-2 text-xs font-medium text-[#1F2937] hover:bg-[#F7F2E9] disabled:opacity-60">
                        {busy ? <LoaderCircle className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />} {busy ? "Menyimpan..." : "Tambah Teks"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
}
