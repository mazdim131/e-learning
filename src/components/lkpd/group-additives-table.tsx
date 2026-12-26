"use client";

import * as React from "react";
import { Plus, RefreshCw, Trash2, LoaderCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import { parseAdditives, type GroupProductRow } from "@/lib/lkpd/parse-additives";
import {
  ADDITIVE_CATEGORIES,
  CATEGORY_LABELS,
  type AdditiveCategory,
  type GroupAdditiveRow,
  normalizeInsCode,
  isValidInsCode,
  computeChartData,
  pullFromProducts,
  validateAdditivesForProducts,
} from "@/lib/lkpd/additives";

type Row = GroupAdditiveRow & {
  dirty?: boolean;
  saving?: boolean;
  conflict?: { server: GroupAdditiveRow; local: GroupAdditiveRow } | null;
  lastEditedByOther?: string | null;
  staleFromLayar2?: boolean;
  _localId?: string;
};

function newLocalId() {
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function emptyRow(productPosition: number, source: "auto" | "manual" = "manual"): Row {
  return {
    _localId: newLocalId(),
    productPosition,
    name: "",
    insCode: "",
    category: "",
    functionText: "",
    origin: "",
    source,
    version: 1,
    dirty: true,
    saving: false,
    conflict: null,
    lastEditedByOther: null,
    staleFromLayar2: false,
  };
}

function rowsFromServer(data: Record<string, unknown>[]): Row[] {
  return data.map((r) => ({
    id: String(r.id),
    _localId: `srv-${String(r.id)}`,
    productPosition: Number(r.productPosition) || 1,
    name: String(r.name ?? ""),
    insCode: String(r.insCode ?? ""),
    category: ((r.category as string) || "") as AdditiveCategory | "",
    functionText: String(r.functionText ?? ""),
    origin: ((r.origin as string) || "") as "alami" | "sintetis" | "",
    source: r.source === "auto" ? "auto" : "manual",
    version: Number(r.version) || 1,
    updatedBy: (r.updated_by as string | null) ?? null,
    updatedAt: (r.updated_at as string | null) ?? null,
    dirty: false,
    saving: false,
    conflict: null,
    lastEditedByOther: null,
    staleFromLayar2: false,
  }));
}

const PRODUCT_COLORS = [
  { bg: "bg-[#0F766E]", light: "bg-[#0F766E]/15", text: "text-[#0F766E]", hex: "#0F766E" },
  { bg: "bg-[#F59E0B]", light: "bg-[#F59E0B]/20", text: "text-[#B45309]", hex: "#F59E0B" },
  { bg: "bg-[#6366F1]", light: "bg-[#6366F1]/15", text: "text-[#4F46E5]", hex: "#6366F1" },
  { bg: "bg-[#EC4899]", light: "bg-[#EC4899]/15", text: "text-[#BE185D]", hex: "#EC4899" },
];

export const TABEL1_SCOPE_DEFAULT: "group" | "individual" = "individual";

export default function GroupAdditivesTable({
  groupId,
  groupName,
  products,
  currentUserName,
  onValidityChange,
  onSummaryChange,
  scope = "individual",
  readOnly = false,
  fillerName = null,
  publishedAt = null,
  onPublish,
}: {
  groupId: string;
  groupName: string;
  products: GroupProductRow[];
  currentUserName: string;
  onValidityChange?: (ok: boolean, message: string) => void;
  onSummaryChange?: (rows: Array<{ name: string; category: string; origin: string }>) => void;
  scope?: "group" | "individual";
  readOnly?: boolean;
  fillerName?: string | null;
  publishedAt?: string | null;
  onPublish?: () => Promise<void> | void;
}) {
  const [rows, setRows] = React.useState<Row[]>([]);
  const [loaded, setLoaded] = React.useState(false);
  const [saveState, setSaveState] = React.useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [statusMsg, setStatusMsg] = React.useState("");
  const [pullMsg, setPullMsg] = React.useState("");
  const [showMatrix, setShowMatrix] = React.useState(false);
  const rowsRef = React.useRef<Row[]>(rows);
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const nameInputRefs = React.useRef<Record<string, HTMLInputElement | null>>({});

  React.useEffect(() => { rowsRef.current = rows; }, [rows]);

  const activeProducts = React.useMemo(
    () => products.filter((p) => p.brand.trim() || p.composition.trim() || p.additivesRaw.trim()),
    [products]
  );
  const productOptions = activeProducts.length > 0 ? activeProducts : products.slice(0, 3);

  const markDirty = (idKey: string, patch: Partial<Row>) => {
    if (readOnly) return;
    setRows((prev) => prev.map((r) => ((r._localId ?? r.id) === idKey || r.id === idKey || r._localId === idKey ? { ...r, ...patch, dirty: true } : r)));
    scheduleSave();
  };

  const scheduleSave = React.useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveState("saving");
    saveTimer.current = setTimeout(() => { void flushDirtyRef.current(); }, 1500);
  }, []);

  const loadFromServer = React.useCallback(async () => {
    if (!groupId) { setLoaded(true); return; }
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/additives`, { cache: "no-store" });
      if (!res.ok) { setLoaded(true); return; }
      const data = await res.json() as { additives?: Record<string, unknown>[] };
      const serverRows = rowsFromServer(data.additives ?? []);
      // mark stale auto rows client-side
      const desiredKeys = new Set<string>();
      for (const p of products) {
        for (const name of parseAdditives(p.additivesRaw)) desiredKeys.add(`${p.position}::${name.toLowerCase()}`);
      }
      for (const r of serverRows) {
        if (r.source === "auto" && r.name.trim()) {
          r.staleFromLayar2 = !desiredKeys.has(`${r.productPosition}::${r.name.trim().toLowerCase()}`);
        }
      }
      setRows((prev) => {
        // merge: keep dirty local rows, update others from server
        const dirty = prev.filter((r) => r.dirty || r.saving);
        const dirtyIds = new Set(dirty.map((r) => r.id).filter(Boolean));
        const merged = serverRows.map((sr) => {
          if (sr.id && dirtyIds.has(sr.id)) return prev.find((p) => p.id === sr.id)!;
          const old = prev.find((p) => p.id === sr.id);
          // Preserve stable local key and local-only UI state to avoid input remount/focus loss on poll.
          if (old?._localId) sr._localId = old._localId;
          if (old?.staleFromLayar2) sr.staleFromLayar2 = old.staleFromLayar2 || sr.staleFromLayar2;
          if (old?.lastEditedByOther && !sr.lastEditedByOther) sr.lastEditedByOther = old.lastEditedByOther;
          if (old && old.updatedBy && old.updatedBy !== currentUserName && old.updatedAt !== sr.updatedAt) {
            sr.lastEditedByOther = old.updatedBy ?? sr.updatedBy ?? null;
          }
          // preserve lastEditedByOther marker when server changed
          if (old && sr.updatedAt !== old.updatedAt && sr.updatedBy && sr.updatedBy !== currentUserName) {
            sr.lastEditedByOther = sr.updatedBy;
          }
          return sr;
        });
        // keep local-only rows (no id yet) so newly added rows don't disappear on poll
        for (const d of prev) { if (!d.id && !merged.some((m) => m._localId === d._localId)) merged.push(d); }
        return merged;
      });
      setLoaded(true);
    } catch {
      setLoaded(true);
    }
  }, [groupId, products, currentUserName]);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial async load from server
    void loadFromServer();
    if (!groupId) return;
    const t = setInterval(() => { void loadFromServer(); }, 7000);
    return () => clearInterval(t);
  }, [groupId, loadFromServer]);

  const saveRow = React.useCallback(async (row: Row) => {
    if (!groupId) {
      setRows((prev) => prev.map((r) => (r._localId === row._localId ? { ...r, dirty: false, saving: false } : r)));
      setSaveState("saved");
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSaveState("offline");
      setStatusMsg("Offline: data disimpan di perangkat dan akan dikirim ulang saat online.");
      return;
    }
    setRows((prev) => prev.map((r) => (r._localId === row._localId ? { ...r, saving: true } : r)));
    setSaveState("saving");
    try {
      const payload = {
        productPosition: row.productPosition,
        name: row.name.slice(0, 100),
        insCode: normalizeInsCode(row.insCode).slice(0, 20),
        category: row.category || null,
        functionText: row.functionText.slice(0, 200),
        origin: row.origin || null,
        source: row.source,
      };
      let res: Response;
      if (!row.id) {
        res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/additives`, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/additives/${row.id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload, baseVersion: row.version }),
        });
      }
      if (res.status === 409) {
        const data = await res.json() as { current?: Record<string, unknown> };
        const c = data.current;
        if (c) {
          const serverRow: Row = { ...rowsFromServer([c])[0], _localId: row._localId };
          setRows((prev) => prev.map((r) => r._localId === row._localId ? { ...r, saving: false, dirty: true, conflict: { server: serverRow, local: { ...row } } } : r));
          setSaveState("idle");
          setStatusMsg("Ada konflik versi. Pilih versi yang dipakai.");
          return;
        }
      }
      if (!res.ok) throw new Error("save failed");
      const data = await res.json() as { additive: Record<string, unknown> };
      const saved = rowsFromServer([data.additive])[0];
      setRows((prev) => prev.map((r) => r._localId === row._localId ? { ...saved, _localId: row._localId, staleFromLayar2: r.staleFromLayar2, lastEditedByOther: r.lastEditedByOther } : r));
      setSaveState("saved");
      setStatusMsg("");
    } catch {
      setRows((prev) => prev.map((r) => (r._localId === row._localId ? { ...r, saving: false } : r)));
      setSaveState("offline");
      setStatusMsg("Gagal terhubung: data disimpan di perangkat dan akan dikirim ulang saat online.");
    }
  }, [groupId]);

  const flushDirtyRef = React.useRef<() => Promise<void>>(async () => {});
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability -- sync latest saver into ref
    flushDirtyRef.current = async () => {
      const snapshot = rowsRef.current;
      const dirty = snapshot.filter((r) => r.dirty && !r.saving && !r.conflict);
      for (const r of dirty) await saveRow(r);
      if (rowsRef.current.every((r) => !r.dirty && !r.saving)) { setSaveState("saved"); }
    };
  });

  React.useEffect(() => {
    const flushDirty = () => { void flushDirtyRef.current(); };
    const id = setInterval(flushDirty, 30000);
    const onHide = () => { flushDirty(); };
    const onOnline = () => { flushDirty(); };
    window.addEventListener("beforeunload", onHide);
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") onHide(); });
    window.addEventListener("online", onOnline);
    return () => { clearInterval(id); window.removeEventListener("beforeunload", onHide); window.removeEventListener("online", onOnline); };
  }, []);

  const addRow = () => {
    if (readOnly) return;
    if (rows.length >= 40) { setStatusMsg("Maksimal 40 baris per kelompok."); return; }
    const last = rows[rows.length - 1];
    const pos = last?.productPosition ?? (productOptions[0]?.position ?? 1);
    const row = emptyRow(pos, "manual");
    setRows((prev) => [...prev, row]);
    setTimeout(() => { nameInputRefs.current[row._localId!]?.focus(); }, 0);
  };

  const deleteRow = async (row: Row) => {
    if (readOnly) return;
    const label = row.name.trim() || "baris ini";
    if (!confirm(`Hapus "${label}"?`)) return;
    if (row.id && groupId) {
      try { await fetch(`/api/groups/${encodeURIComponent(groupId)}/additives/${row.id}`, { method: "DELETE" }); } catch { /* ignore */ }
    }
    setRows((prev) => prev.filter((r) => r._localId !== row._localId));
  };

  const resolveConflict = (row: Row, choice: "server" | "local") => {
    if (!row.conflict) return;
    if (choice === "server") {
      setRows((prev) => prev.map((r) => r._localId === row._localId ? { ...row.conflict!.server, _localId: row._localId, conflict: null, dirty: false, saving: false } : r));
    } else {
      const local = row.conflict.local;
      const serverVersion = row.conflict.server.version;
      setRows((prev) => prev.map((r) => r._localId === row._localId ? { ...r, ...local, version: serverVersion, conflict: null, dirty: true } : r));
      setTimeout(() => { const cur = rowsRef.current.find((r) => r._localId === row._localId); if (cur) void saveRow(cur); }, 0);
    }
  };

  const pullFromLayar2 = async () => {
    if (readOnly) return;
    // client-side merge (deterministic, no-overwrite)
    const result = pullFromProducts(rowsRef.current as GroupAdditiveRow[], products);
    // mark stale on existing rows
    const merged = (result.rows as Row[]).map((r) => {
      const existing = rowsRef.current.find((x) => (x.id && r.id && x.id === r.id) || (x._localId === r._localId));
      return { ...emptyRow(r.productPosition, r.source), ...existing, ...r, _localId: existing?._localId ?? r._localId ?? newLocalId() } as Row;
    });
    setRows(merged);
    setPullMsg(`${result.added} baris baru ditambahkan, ${result.existing} sudah ada${result.stale ? `, ${result.stale} baris auto tidak ada lagi di Layar 2` : ""}.`);
    // save new dirty rows
    scheduleSave();
    // also trigger server pull to create server-side rows for consistency
    if (groupId) {
      try {
        const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/additives/pull-from-products`, { method: "POST" });
        if (res.ok) {
          const data = await res.json() as { additives?: Record<string, unknown>[]; summary?: { added: number; existing: number; stale: number } };
          if (data.additives) {
            const serverRows = rowsFromServer(data.additives);
            // preserve local dirty manual edits
            setRows((prev) => {
              const kept = prev.filter((p) => p.dirty && !p.id).map((p) => p); // local unsaved
              const merged2 = serverRows.map((sr) => {
                const local = prev.find((p) => p.id === sr.id);
                if (local?.dirty) return local;
                if (local?._localId) sr._localId = local._localId;
                // mark stale
                const desiredKeys = new Set<string>();
                for (const p of products) for (const name of parseAdditives(p.additivesRaw)) desiredKeys.add(`${p.position}::${name.toLowerCase()}`);
                sr.staleFromLayar2 = sr.source === "auto" && sr.name.trim() ? !desiredKeys.has(`${sr.productPosition}::${sr.name.trim().toLowerCase()}`) : false;
                return sr;
              });
              return [...merged2, ...kept];
            });
            if (data.summary) setPullMsg(`${data.summary.added} baris baru ditambahkan, ${data.summary.existing} sudah ada${data.summary.stale ? `, ${data.summary.stale} baris auto tidak ada lagi di Layar 2` : ""}.`);
          }
        }
      } catch { /* local merge already applied */ }
    }
  };

  const chartData = React.useMemo(() => computeChartData(rows as GroupAdditiveRow[], products), [rows, products]);
  const maxTotal = Math.max(0, ...chartData.map((c) => c.total));
  const validation = validateAdditivesForProducts(rows as GroupAdditiveRow[], products);
  const onValidityChangeRef = React.useRef(onValidityChange);
  React.useEffect(() => { onValidityChangeRef.current = onValidityChange; }, [onValidityChange]);
  const onSummaryChangeRef = React.useRef(onSummaryChange);
  React.useEffect(() => { onSummaryChangeRef.current = onSummaryChange; }, [onSummaryChange]);
  const lastSummaryRef = React.useRef("");

  React.useEffect(() => {
    onValidityChangeRef.current?.(validation.ok, validation.message);
  }, [validation.ok, validation.message]);

  React.useEffect(() => {
    const summary = rows
      .filter((r) => r.name.trim() || r.insCode.trim() || r.category || r.origin)
      .map((r) => ({ name: r.name.trim(), category: r.category || "", origin: r.origin || "", insCode: r.insCode.trim() }));
    const json = JSON.stringify(summary);
    if (json === lastSummaryRef.current) return;
    lastSummaryRef.current = json;
    onSummaryChangeRef.current?.(summary);
  }, [rows]);

  const statusText = saveState === "saving" ? "Menyimpan..." : saveState === "offline" ? "Offline (tersimpan lokal)" : (loaded ? "Tersimpan" : "Memuat...");
  const canAdd = rows.length < 40;

  const showBanner = scope === "group";
  const canEdit = !readOnly;

  return (
    <div className="space-y-4">
      {showBanner && (
        readOnly ? (
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#D7E3EA] bg-[#F3F7FA] px-4 py-3">
            <p className="text-sm text-[#374151]">
              <span className="font-semibold text-[#334155]">Mode Baca.</span>{" "}
              Kamu anggota {groupName || "kelompok ini"}. Isian kelompok diisi oleh <span className="font-semibold">{fillerName || "pengisi kelompok"}</span>.
              {publishedAt ? <> Kamu melihat versi terkirim {new Date(publishedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}.</> : <> <span className="font-medium">Menunggu pengisi mengirim data.</span></>}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-medium text-[#64748B] border border-[#D7E3EA]">Mode Baca</span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFE3D5] bg-[#EDF8F3] px-4 py-3">
            <p className="text-sm text-[#374151]">
              <span className="font-semibold text-[#0F766E]">Pengisi Kelompok ({groupName || "Kelompok"}):</span>{" "}
              Kamu ditetapkan sebagai perwakilan pengisi isian kelompok. Anggota lain di {groupName || "kelompok ini"} akan melihat data ini dalam <span className="font-semibold">Mode Baca</span>.
            </p>
            {onPublish && (
              <button type="button" onClick={() => void onPublish()} className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]">
                Kirim ke Kelompok
              </button>
            )}
          </div>
        )
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#6B7280]" aria-live="polite">
            {saveState === "saving" ? <LoaderCircle className="size-3.5 animate-spin text-[#0F766E]" /> : saveState === "offline" ? <AlertTriangle className="size-3.5 text-amber-600" /> : <CheckCircle2 className="size-3.5 text-[#0F766E]" />}
            <span>{statusText}</span>
            {groupName ? <span className="text-[#9CA3AF]"></span> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={!canEdit} onClick={() => void pullFromLayar2()} className="inline-flex items-center gap-2 rounded-full border border-[#BFE3D5] bg-[#EDF8F3] px-4 py-2 text-sm font-semibold text-[#0F766E] hover:bg-[#DFF1EA] disabled:opacity-50">
            <RefreshCw className="size-4" aria-hidden="true" /> Tarik Produk dari Layar 2
          </button>
          <button type="button" disabled={!canAdd || !canEdit} onClick={addRow} className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#115E59] disabled:opacity-50">
            <Plus className="size-4" aria-hidden="true" /> Tambah Baris Zat Aditif
          </button>
        </div>
      </div>

      {pullMsg && <p className="text-sm text-[#0F766E]" aria-live="polite">{pullMsg}</p>}

      {/* Rujukan Produk */}
      <div className="rounded-2xl border border-[#E7E2D9] bg-[#FAF8F4] p-4">
        <p className="text-sm font-semibold text-[#1F2937]">Rujukan Produk &amp; Komposisi Kelompok (Dari Layar 2)</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {productOptions.map((p, i) => (
            <div key={p.position} className="rounded-xl border border-[#E7E2D9] bg-white p-3">
              <p className="text-sm font-semibold text-[#0F766E]">{p.position}. {p.brand.trim() || `Produk ${p.position}`}</p>
              <p className="mt-2 text-xs text-[#6B7280]"><span className="font-semibold text-[#374151]">Komposisi:</span> {p.composition.trim() || "-"}</p>
              <p className="mt-1 text-xs text-[#6B7280]"><span className="font-semibold text-[#374151]">Zat Aditif:</span> {p.additivesRaw.trim() || "-"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block rounded-2xl border border-[#E7E2D9] bg-white overflow-x-auto">
        <table className="w-full min-w-[980px] text-sm">
          <thead className="bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
            <tr>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left w-[52px]">No</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left w-[170px]">Nama Merk (Layar 2)</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left w-[170px]">Nama Bahan Zat Aditif</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left w-[110px]">Kode INS</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left w-[170px]">Golongan</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left">Fungsi</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3 text-left w-[140px]">Alami / Sintetis</th>
              <th className="border-b border-[#E7E2D9] px-2 py-3 w-[44px]"></th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-5 text-sm text-[#6B7280]">Belum ada baris. Tarik produk dari Layar 2 atau tambah baris.</td></tr>
            )}
            {rows.map((row, idx) => {
              const key = row._localId!;
              const insInvalid = row.insCode.trim().length > 0 && !isValidInsCode(row.insCode);
              return (
                <tr key={key} className="border-b border-[#EFEAE2] last:border-b-0 align-top">
                  <td className="px-3 py-3 text-sm text-[#374151]">{idx + 1}</td>
                  <td className="px-2 py-2">
                    <select aria-label={`Nama merk baris ${idx + 1}`} value={row.productPosition} disabled={!canEdit} onChange={(e) => markDirty(key, { productPosition: Number(e.target.value) })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-2.5 py-2.5 text-[13px] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                      {(productOptions.length > 0 ? productOptions : [{ position: row.productPosition, brand: "", composition: "", additivesRaw: "" } as GroupProductRow]).map((p) => <option key={p.position} value={p.position}>{p.brand.trim() || `Produk ${p.position}`}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input aria-label={`Nama bahan baris ${idx + 1}`} value={row.name} maxLength={100} disabled={!canEdit} onChange={(e) => markDirty(key, { name: e.target.value })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-2.5 py-2.5 text-[13px] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
                    {row.staleFromLayar2 && <p className="mt-1 text-[10px] text-amber-700">Tidak ada lagi di Layar 2</p>}
                    {row.lastEditedByOther && <p className="mt-1 text-[10px] text-[#9CA3AF]">diedit oleh {row.lastEditedByOther}</p>}
                  </td>
                  <td className="px-2 py-2">
                    <input aria-label={`Kode INS baris ${idx + 1}`} value={row.insCode} maxLength={20} disabled={!canEdit} onChange={(e) => markDirty(key, { insCode: e.target.value })} onBlur={(e) => { const n = normalizeInsCode(e.target.value); if (n && n !== e.target.value) markDirty(key, { insCode: n }); }} placeholder="mis. 102" className="w-full rounded-xl border border-[#E7E2D9] bg-white px-2.5 py-2.5 font-mono text-[13px] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
                    {insInvalid && <p className="mt-1 text-[10px] text-amber-700">Format belum dikenali.</p>}
                  </td>
                  <td className="px-2 py-2">
                    <select aria-label={`Golongan baris ${idx + 1}`} value={row.category} disabled={!canEdit} onChange={(e) => markDirty(key, { category: e.target.value as AdditiveCategory | "" })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-2.5 py-2.5 text-[13px] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                      <option value="">Pilih golongan</option>
                      {ADDITIVE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>)}
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <input aria-label={`Fungsi baris ${idx + 1}`} value={row.functionText} maxLength={200} disabled={!canEdit} onChange={(e) => markDirty(key, { functionText: e.target.value })} placeholder="Fungsi zat..." className="w-full rounded-xl border border-[#E7E2D9] bg-white px-2.5 py-2.5 text-[13px] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
                    {row.conflict && (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                        <p className="font-medium">Konflik versi.</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <button type="button" onClick={() => resolveConflict(row, "server")} className="rounded border border-amber-300 bg-white px-2 py-0.5">Pakai versi terbaru</button>
                          <button type="button" onClick={() => resolveConflict(row, "local")} className="rounded bg-[#0F766E] px-2 py-0.5 text-white">Pertahankan tulisanku</button>
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2">
                    <select aria-label={`Alami atau sintetis baris ${idx + 1}`} value={row.origin} disabled={!canEdit} onChange={(e) => markDirty(key, { origin: e.target.value as "alami" | "sintetis" | "" })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-2.5 py-2.5 text-[13px] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                      <option value="">Pilih</option>
                      <option value="alami">Alami</option>
                      <option value="sintetis">Sintetis</option>
                    </select>
                  </td>
                  <td className="px-2 py-2 text-center">
                    {canEdit && <button type="button" onClick={() => void deleteRow(row)} aria-label={`Hapus baris ${idx + 1}`} className="inline-flex size-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {rows.length === 0 && <div className="rounded-2xl border border-[#E7E2D9] bg-white p-4 text-sm text-[#6B7280]">Belum ada baris. Tarik produk dari Layar 2 atau tambah baris.</div>}
        {rows.map((row, idx) => {
          const key = row._localId!;
          const insInvalid = row.insCode.trim().length > 0 && !isValidInsCode(row.insCode);
          return (
            <div key={key} className="rounded-2xl border border-[#E7E2D9] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F3EFE6] text-xs font-bold text-[#1F2937]">{idx + 1}</span>
                {canEdit && <button type="button" onClick={() => void deleteRow(row)} aria-label={`Hapus baris ${idx + 1}`} className="inline-flex size-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>}
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]" htmlFor={`ga-m-prod-${key}`}>Nama Merk (Layar 2)</label>
                <select id={`ga-m-prod-${key}`} value={row.productPosition} disabled={!canEdit} onChange={(e) => markDirty(key, { productPosition: Number(e.target.value) })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                  {productOptions.map((p) => <option key={p.position} value={p.position}>{p.brand.trim() || `Produk ${p.position}`}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]" htmlFor={`ga-m-name-${key}`}>Nama Bahan Zat Aditif</label>
                <input id={`ga-m-name-${key}`} value={row.name} maxLength={100} disabled={!canEdit} onChange={(e) => markDirty(key, { name: e.target.value })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B7280]" htmlFor={`ga-m-ins-${key}`}>Kode INS</label>
                  <input id={`ga-m-ins-${key}`} value={row.insCode} maxLength={20} disabled={!canEdit} onChange={(e) => markDirty(key, { insCode: e.target.value })} onBlur={(e) => { const n = normalizeInsCode(e.target.value); if (n && n !== e.target.value) markDirty(key, { insCode: n }); }} placeholder="mis. 102" className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 font-mono text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
                  {insInvalid && <p className="mt-1 text-[11px] text-amber-700">Format belum dikenali.</p>}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#6B7280]" htmlFor={`ga-m-cat-${key}`}>Golongan</label>
                  <select id={`ga-m-cat-${key}`} value={row.category} disabled={!canEdit} onChange={(e) => markDirty(key, { category: e.target.value as AdditiveCategory | "" })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                    <option value="">Pilih golongan</option>
                    {ADDITIVE_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]" htmlFor={`ga-m-fn-${key}`}>Fungsi</label>
                <input id={`ga-m-fn-${key}`} value={row.functionText} maxLength={200} disabled={!canEdit} onChange={(e) => markDirty(key, { functionText: e.target.value })} placeholder="Fungsi zat..." className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#6B7280]" htmlFor={`ga-m-origin-${key}`}>Alami / Sintetis</label>
                <select id={`ga-m-origin-${key}`} value={row.origin} disabled={!canEdit} onChange={(e) => markDirty(key, { origin: e.target.value as "alami" | "sintetis" | "" })} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                  <option value="">Pilih</option>
                  <option value="alami">Alami</option>
                  <option value="sintetis">Sintetis</option>
                </select>
              </div>
              {row.staleFromLayar2 && <p className="text-[11px] text-amber-700">Tidak ada lagi di Layar 2 (hapus manual jika perlu).</p>}
              {row.lastEditedByOther && <p className="text-[11px] text-[#9CA3AF]">diedit oleh {row.lastEditedByOther}</p>}
              {row.conflict && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                  <p className="font-medium">Konflik versi.</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <button type="button" onClick={() => resolveConflict(row, "server")} className="rounded border border-amber-300 bg-white px-2 py-0.5">Pakai versi terbaru</button>
                    <button type="button" onClick={() => resolveConflict(row, "local")} className="rounded bg-[#0F766E] px-2 py-0.5 text-white">Pertahankan tulisanku</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!validation.ok && <p className="text-sm text-amber-700" aria-live="polite">{validation.message}</p>}
      {statusMsg && <p className="text-xs text-[#6B7280]" aria-live="polite">{statusMsg}</p>}

      {/* Chart */}
      <div className="rounded-2xl border border-[#E7E2D9] bg-[#FAF8F4] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-[#1F2937]">Grafik Batang Otomatis: Jumlah Zat Aditif per Golongan</p>
          <button type="button" onClick={() => setShowMatrix((v) => !v)} className="rounded-full border border-[#E7E2D9] bg-white px-3 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F8F7F4]">
            {showMatrix ? "Tampilkan sebagai grafik" : "Tampilkan sebagai tabel"}
          </button>
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap gap-3">
          {productOptions.map((p, i) => {
            const c = PRODUCT_COLORS[i % PRODUCT_COLORS.length];
            return (
              <div key={p.position} className="inline-flex items-center gap-2 text-xs text-[#374151]">
                <span className={`inline-block h-3 w-3 rounded-sm ${c.bg}`} aria-hidden="true" />
                <span>{p.brand.trim() || `Produk ${p.position}`}</span>
              </div>
            );
          })}
        </div>

        {!showMatrix ? (
          <div className="mt-4 space-y-2.5">
            {chartData.map((bar) => {
              const total = bar.total;
              const widthPct = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
              const aria = `${bar.label}: ${total} zat aditif${bar.segments.length ? ", " + bar.segments.map((s) => `${s.brand} ${s.count}`).join(", ") : ""}`;
              return (
                <div key={bar.category} className="grid grid-cols-[140px_1fr_36px] items-center gap-3">
                  <div className="text-sm text-[#374151]">{bar.label}</div>
                  <div className="h-6 rounded-md bg-[#ECEAE5] overflow-hidden" role="img" aria-label={aria} tabIndex={0}>
                    <div className="flex h-full" style={{ width: `${widthPct}%`, minWidth: total > 0 ? 2 : 0 }}>
                      {bar.segments.map((seg) => {
                        const segPct = total > 0 ? (seg.count / total) * 100 : 0;
                        const pIdx = Math.max(0, productOptions.findIndex((p) => p.position === seg.productPosition));
                        const c = PRODUCT_COLORS[pIdx % PRODUCT_COLORS.length];
                        return (
                          <div key={seg.productPosition} className={`${c.bg} h-full relative group`} style={{ width: `${segPct}%` }} title={`${seg.brand}: ${seg.count}`}>
                            <span className="sr-only">{seg.brand}: {seg.count}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="text-right font-mono text-sm text-[#374151]">{total}</div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border border-[#E7E2D9] bg-white">
              <thead className="bg-[#F8F7F4]">
                <tr>
                  <th className="border-b border-[#E7E2D9] px-3 py-2 text-left font-medium">Golongan</th>
                  {productOptions.map((p) => <th key={p.position} className="border-b border-[#E7E2D9] px-3 py-2 text-center font-medium">{p.brand.trim() || `Produk ${p.position}`}</th>)}
                  <th className="border-b border-[#E7E2D9] px-3 py-2 text-center font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {chartData.map((bar) => (
                  <tr key={bar.category} className="odd:bg-white even:bg-[#FCFAF7]">
                    <td className="border-b border-[#EFEAE2] px-3 py-2">{bar.label}</td>
                    {productOptions.map((p) => {
                      const seg = bar.segments.find((s) => s.productPosition === p.position);
                      return <td key={p.position} className="border-b border-[#EFEAE2] px-3 py-2 text-center font-mono">{seg?.count ?? 0}</td>;
                    })}
                    <td className="border-b border-[#EFEAE2] px-3 py-2 text-center font-mono font-semibold">{bar.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
