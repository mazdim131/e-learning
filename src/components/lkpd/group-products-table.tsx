"use client";

import * as React from "react";
import { Plus, LoaderCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  type GroupProductRow,
  makeEmptyProductRows,
  validateGroupProducts,
  MAX_PRODUCTS,
} from "@/lib/lkpd/parse-additives";

type ServerRow = GroupProductRow & {
  version: number;
  updated_by: string | null;
  updated_at: string | null;
  dirty?: boolean;
  saving?: boolean;
  conflict?: { server: ServerRow; local: GroupProductRow } | null;
  lastEditedByOther?: string | null;
};

function slugGroupName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "").slice(0, 60) || "tanpa-kelompok";
}

export function makeGroupId(classId: string, groupName: string): string {
  return `${classId}--${slugGroupName(groupName)}`;
}

function toServerRows(rows: GroupProductRow[]): ServerRow[] {
  return rows.map((r) => ({ ...r, version: 1, updated_by: null, updated_at: null, dirty: false, saving: false, conflict: null, lastEditedByOther: null }));
}

function normalizeRows(input: unknown): GroupProductRow[] | null {
  if (!Array.isArray(input)) return null;
  const rows: GroupProductRow[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    const position = Number(r.position);
    if (!Number.isInteger(position) || position < 1 || position > 4) continue;
    rows.push({
      position,
      brand: String(r.brand ?? "").slice(0, 80),
      composition: String(r.composition ?? "").slice(0, 1000),
      additivesRaw: String(r.additivesRaw ?? r.additives_raw ?? "").slice(0, 500),
    });
  }
  if (rows.length === 0) return null;
  rows.sort((a, b) => a.position - b.position);
  return rows;
}

function rowsEqual(a: GroupProductRow, b: GroupProductRow) {
  return a.brand === b.brand && a.composition === b.composition && a.additivesRaw === b.additivesRaw;
}

export function parseProductsFromAnswers(raw: string | undefined): GroupProductRow[] {
  if (!raw) return makeEmptyProductRows();
  try {
    const parsed = JSON.parse(raw);
    return normalizeRows(parsed) ?? makeEmptyProductRows();
  } catch {
    return makeEmptyProductRows();
  }
}

export default function GroupProductsTable({
  groupId,
  groupName,
  currentUserName,
  value,
  onChange,
  onValidityChange,
  readOnly = false,
}: {
  groupId: string; // kosong jika belum ada kelas/kelompok
  groupName: string;
  currentUserName: string;
  value: GroupProductRow[];
  onChange: (rows: GroupProductRow[]) => void;
  onValidityChange?: (ok: boolean) => void;
  readOnly?: boolean;
}) {
  const [rows, setRows] = React.useState<ServerRow[]>(() => toServerRows(value.length ? value : makeEmptyProductRows()));
  const [saveState, setSaveState] = React.useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [saveMsg, setSaveMsg] = React.useState<string>("");
  const [lastSavedAt, setLastSavedAt] = React.useState<number | null>(null);
  const rowsRef = React.useRef(rows);
  const groupIdRef = React.useRef(groupId);
  const saveTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollingRef = React.useRef<ReturnType<typeof setInterval> | null>(null);
  const brandInputRefs = React.useRef<Record<number, HTMLInputElement | null>>({});
  const pendingEmitRef = React.useRef<GroupProductRow[] | null>(null);
  const onChangeRef = React.useRef(onChange);
  const onValidityChangeRef = React.useRef(onValidityChange);
  React.useEffect(() => { onChangeRef.current = onChange; }, [onChange]);
  React.useEffect(() => { onValidityChangeRef.current = onValidityChange; }, [onValidityChange]);
  const onlineRef = React.useRef<boolean>(typeof navigator === "undefined" ? true : navigator.onLine);

  React.useEffect(() => { rowsRef.current = rows; }, [rows]);
  React.useEffect(() => {
    if (pendingEmitRef.current) {
      const pending = pendingEmitRef.current;
      pendingEmitRef.current = null;
      onChangeRef.current(pending);
      onValidityChangeRef.current?.(validateGroupProducts(pending).ok);
    }
  });
  React.useEffect(() => { groupIdRef.current = groupId; }, [groupId]);

  // sync incoming value (e.g. load from localStorage) only when group changes / initial
  const lastValueKey = React.useRef("");
  React.useEffect(() => {
    const key = JSON.stringify(value.map((r) => [r.position, r.brand, r.composition, r.additivesRaw]));
    if (key === lastValueKey.current) return;
    // Only adopt external value if we don't have local dirty edits
    if (rowsRef.current.some((r) => r.dirty || r.saving)) return;
    lastValueKey.current = key;
    const normalized = value.length ? value : makeEmptyProductRows();
    setRows((prev) => {
      const byPos = new Map(prev.map((r) => [r.position, r]));
      return toServerRows(normalized).map((r) => {
        const old = byPos.get(r.position);
        return old ? { ...r, version: old.version, updated_by: old.updated_by, updated_at: old.updated_at, lastEditedByOther: old.lastEditedByOther } : r;
      });
    });
  }, [value]);

  const emitChange = React.useCallback((next: ServerRow[]) => {
    const plain: GroupProductRow[] = next.map(({ position, brand, composition, additivesRaw }) => ({ position, brand, composition, additivesRaw }));
    onChangeRef.current(plain);
    onValidityChangeRef.current?.(validateGroupProducts(plain).ok);
  }, []);

  // Load from server
  const loadFromServer = React.useCallback(async (opts?: { silent?: boolean }) => {
    if (!groupId) return;
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/products`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json() as { products?: Array<Record<string, unknown>> };
      const serverProducts = (data.products ?? []) as Array<Record<string, unknown>>;
      setRows((prev) => {
        let changed = false;
        const next = prev.map((local) => {
          const sp = serverProducts.find((p) => Number(p.position) === local.position);
          if (!sp) return local;
          const serverRow: ServerRow = {
            position: local.position,
            brand: String(sp.brand ?? ""),
            composition: String(sp.composition ?? ""),
            additivesRaw: String(sp.additives_raw ?? ""),
            version: Number(sp.version ?? 1),
            updated_by: (sp.updated_by as string | null) ?? null,
            updated_at: (sp.updated_at as string | null) ?? null,
            dirty: local.dirty,
            saving: local.saving,
            conflict: local.conflict,
            lastEditedByOther: local.lastEditedByOther,
          };

          // If local has unsaved edits, don't overwrite; detect conflict on version mismatch at save time.
          if (local.dirty || local.saving) return local;

          const serverData = { position: serverRow.position, brand: serverRow.brand, composition: serverRow.composition, additivesRaw: serverRow.additivesRaw };
          const localData = { position: local.position, brand: local.brand, composition: local.composition, additivesRaw: local.additivesRaw };
          if (!rowsEqual(serverData, localData) || serverRow.version !== local.version) {
            changed = true;
            const editedByOther = serverRow.updated_by && serverRow.updated_by !== currentUserName ? serverRow.updated_by : local.lastEditedByOther;
            return { ...serverRow, dirty: false, saving: false, conflict: null, lastEditedByOther: editedByOther ?? null };
          }
          return { ...local, version: serverRow.version, updated_by: serverRow.updated_by, updated_at: serverRow.updated_at };
        });
        if (changed) {
          pendingEmitRef.current = next.map(({ position, brand, composition, additivesRaw }) => ({ position, brand, composition, additivesRaw }));
          return next;
        }
        return prev;
      });
      if (!opts?.silent) setSaveMsg("");
    } catch {
      // offline / error: keep local
    }
  }, [groupId, currentUserName]);

  React.useEffect(() => {
    if (!groupId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial async load from server
    void loadFromServer();
    pollingRef.current = setInterval(() => { void loadFromServer({ silent: true }); }, 7000);
    return () => { if (pollingRef.current) clearInterval(pollingRef.current); };
  }, [groupId, loadFromServer]);

  const saveRow = React.useCallback(async (position: number, override?: { baseVersion?: number; row?: GroupProductRow }) => {
    const gid = groupIdRef.current;
    const current = rowsRef.current.find((r) => r.position === position);
    if (!current) return;
    const rowData = override?.row ?? { position: current.position, brand: current.brand, composition: current.composition, additivesRaw: current.additivesRaw };
    const baseVersion = override?.baseVersion ?? current.version;

    if (!gid) {
      // No group id (no class/group assigned): local-only.
      setSaveState("saved");
      setLastSavedAt(Date.now());
      setSaveMsg("Tersimpan lokal (kelompok belum diatur).");
      setRows((prev) => prev.map((r) => r.position === position ? { ...r, dirty: false, saving: false } : r));
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSaveState("offline");
      setSaveMsg("Offline: data disimpan di perangkat dan akan dikirim ulang saat online.");
      return;
    }

    setRows((prev) => prev.map((r) => r.position === position ? { ...r, saving: true } : r));
    setSaveState("saving");
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(gid)}/products/${position}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brand: rowData.brand, composition: rowData.composition, additives_raw: rowData.additivesRaw, baseVersion }),
      });

      if (res.status === 409) {
        const data = await res.json() as { current?: Record<string, unknown> | null };
        const server = data.current;
        setRows((prev) => prev.map((r) => {
          if (r.position !== position) return r;
          const serverRow: ServerRow | null = server ? {
            position,
            brand: String(server.brand ?? ""),
            composition: String(server.composition ?? ""),
            additivesRaw: String(server.additives_raw ?? ""),
            version: Number(server.version ?? r.version),
            updated_by: (server.updated_by as string | null) ?? null,
            updated_at: (server.updated_at as string | null) ?? null,
            dirty: false, saving: false, conflict: null, lastEditedByOther: null,
          } : null;
          return { ...r, saving: false, dirty: true, conflict: serverRow ? { server: serverRow, local: rowData } : { server: { ...r, version: r.version + 1 }, local: rowData } };
        }));
        setSaveState("idle");
        setSaveMsg("Ada konflik versi pada baris ini. Pilih versi yang dipakai.");
        return;
      }

      if (!res.ok) throw new Error("save failed");
      const data = await res.json() as { product: Record<string, unknown> };
      const p = data.product;
      setRows((prev) => prev.map((r) => r.position !== position ? r : ({
        ...r,
        brand: String(p.brand ?? r.brand),
        composition: String(p.composition ?? r.composition),
        additivesRaw: String(p.additives_raw ?? r.additivesRaw),
        version: Number(p.version ?? r.version),
        updated_by: (p.updated_by as string | null) ?? r.updated_by,
        updated_at: (p.updated_at as string | null) ?? r.updated_at,
        dirty: false,
        saving: false,
        conflict: null,
      })));
      setSaveState("saved");
      setLastSavedAt(Date.now());
      setSaveMsg("");
    } catch {
      // network failure: keep local, mark offline-ish
      setRows((prev) => prev.map((r) => r.position === position ? { ...r, saving: false } : r));
      setSaveState("offline");
      setSaveMsg("Gagal terhubung: data disimpan di perangkat dan akan dikirim ulang saat online.");
    }
  }, []);

  const flushDirty = React.useCallback(async () => {
    const dirty = rowsRef.current.filter((r) => r.dirty && !r.saving && !r.conflict);
    for (const r of dirty) {
      await saveRow(r.position);
    }
  }, [saveRow]);

  const scheduleSave = React.useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaveState("saving");
    saveTimer.current = setTimeout(() => { void flushDirty(); }, 1500);
  }, [flushDirty]);

  // periodic save every 30s
  React.useEffect(() => {
    const id = setInterval(() => { void flushDirty(); }, 30000);
    return () => clearInterval(id);
  }, [flushDirty]);

  // save on unmount / page hide
  const flushDirtyRef2 = React.useRef(flushDirty);
  React.useEffect(() => { flushDirtyRef2.current = flushDirty; }, [flushDirty]);
  React.useEffect(() => {
    const onHide = () => { void flushDirtyRef2.current(); };
    const onVis = () => { if (document.visibilityState === "hidden") onHide(); };
    const onOnline = () => { onlineRef.current = true; void flushDirtyRef2.current(); };
    const onOffline = () => { onlineRef.current = false; setSaveState("offline"); setSaveMsg("Offline: data disimpan di perangkat dan akan dikirim ulang saat online."); };
    window.addEventListener("beforeunload", onHide);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("beforeunload", onHide);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const updateField = (position: number, field: keyof GroupProductRow, value: string) => {
    const limits: Record<string, number> = { brand: 80, composition: 1000, additivesRaw: 500 };
    const nextVal = value.slice(0, limits[field] ?? 500);
    setRows((prev) => {
      const next = prev.map((r) => r.position === position ? { ...r, [field]: nextVal, dirty: true } : r);
      pendingEmitRef.current = next.map(({ position, brand, composition, additivesRaw }) => ({ position, brand, composition, additivesRaw }));
      return next;
    });
    scheduleSave();
  };

  const addRow4 = () => {
    if (rows.some((r) => r.position === 4)) return;
    const next = [...rows, { position: 4, brand: "", composition: "", additivesRaw: "", version: 1, updated_by: null, updated_at: null, dirty: false, saving: false, conflict: null, lastEditedByOther: null } as ServerRow]
      .sort((a, b) => a.position - b.position);
    setRows(next);
    pendingEmitRef.current = next.map(({ position, brand, composition, additivesRaw }) => ({ position, brand, composition, additivesRaw }));
    setTimeout(() => { brandInputRefs.current[4]?.focus(); }, 0);
  };

  const resolveConflict = (position: number, choice: "server" | "local") => {
    const row = rowsRef.current.find((r) => r.position === position);
    if (!row?.conflict) return;
    if (choice === "server") {
      const s = row.conflict.server;
      setRows((prev) => {
        const next = prev.map((r) => r.position === position ? { ...s, dirty: false, saving: false, conflict: null, lastEditedByOther: s.updated_by ?? null } : r);
        pendingEmitRef.current = next.map(({ position, brand, composition, additivesRaw }) => ({ position, brand, composition, additivesRaw }));
        return next;
      });
    } else {
      // keep local, retry with server's latest version
      const local = row.conflict.local;
      const serverVersion = row.conflict.server.version;
      setRows((prev) => prev.map((r) => r.position === position ? { ...r, ...local, dirty: true, conflict: null } : r));
      void saveRow(position, { baseVersion: serverVersion, row: local });
    }
  };

  const validation = validateGroupProducts(rows.map(({ position, brand, composition, additivesRaw }) => ({ position, brand, composition, additivesRaw })));
  const hasRow4 = rows.some((r) => r.position === 4);
  const showAdd = !hasRow4 && rows.length < MAX_PRODUCTS;
  const statusText = saveState === "saving" ? "Menyimpan..." : saveState === "offline" ? "Offline (tersimpan lokal)" : (lastSavedAt ? "Tersimpan" : "Siap");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-[#1F2937]">3. Daftar 3-4 Produk Jajanan Kelompok (Tanpa Unggah Foto)</p>
          <p className="mt-1 text-sm text-[#6B7280]">
            Data ini otomatis terhubung ke Tabel 1 (Layar 3) dan Hasil Karya (Layar 4) seluruh anggota kelompok.
          </p>
          <div className="mt-2 flex items-center gap-2 text-xs text-[#6B7280]" aria-live="polite">
            {saveState === "saving" ? <LoaderCircle className="size-3.5 animate-spin text-[#0F766E]" /> : saveState === "offline" ? <AlertTriangle className="size-3.5 text-amber-600" /> : <CheckCircle2 className="size-3.5 text-[#0F766E]" />}
            <span>{statusText}</span>
          </div>
        </div>
        {showAdd && !readOnly ? (
          <button
            type="button"
            onClick={addRow4}
            aria-label="Tambah produk ke-4"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#115E59]"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah Produk ke-4
          </button>
        ) : null}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-[#E7E2D9] bg-white">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead>
            <tr className="bg-[#F8F7F4] text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
              <th className="w-14 border-b border-[#E7E2D9] px-3 py-3 text-center">No</th>
              <th className="w-[22%] border-b border-[#E7E2D9] px-3 py-3">Nama Merk</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3">Catat Komposisi (dari label kemasan)</th>
              <th className="border-b border-[#E7E2D9] px-3 py-3">Zat Aditif yang Ditemukan (pisahkan koma)</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.position} className="align-top">
                <td className="border-b border-[#EFEAE2] px-3 py-4 text-center font-semibold text-[#1F2937]">{row.position}</td>
                <td className="border-b border-[#EFEAE2] px-3 py-3">
                  <label className="sr-only" htmlFor={`gp-brand-${row.position}`}>Nama merk produk {row.position}</label>
                  <input
                    ref={(el) => { brandInputRefs.current[row.position] = el; }}
                    id={`gp-brand-${row.position}`}
                    value={row.brand}
                    disabled={readOnly} onChange={(e) => updateField(row.position, "brand", e.target.value)}
                    placeholder="mis. Chitato Sapi Panggang"
                    maxLength={80}
                    className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  {row.lastEditedByOther && <p className="mt-1 text-[11px] text-[#9CA3AF]">diedit oleh {row.lastEditedByOther}</p>}
                </td>
                <td className="border-b border-[#EFEAE2] px-3 py-3">
                  <label className="sr-only" htmlFor={`gp-comp-${row.position}`}>Komposisi produk {row.position}</label>
                  <textarea
                    id={`gp-comp-${row.position}`}
                    value={row.composition}
                    disabled={readOnly} onChange={(e) => updateField(row.position, "composition", e.target.value)}
                    placeholder="salin dari label kemasan"
                    maxLength={1000}
                    rows={3}
                    className="w-full resize-y rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </td>
                <td className="border-b border-[#EFEAE2] px-3 py-3">
                  <label className="sr-only" htmlFor={`gp-add-${row.position}`}>Zat aditif produk {row.position}</label>
                  <textarea
                    id={`gp-add-${row.position}`}
                    value={row.additivesRaw}
                    disabled={readOnly} onChange={(e) => updateField(row.position, "additivesRaw", e.target.value)}
                    placeholder="mis. MSG, tartrazin, natrium benzoat"
                    maxLength={500}
                    rows={3}
                    className="w-full resize-y rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                  {row.conflict && (
                    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                      <p className="font-medium">Konflik versi (baris ini juga diedit anggota lain).</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" onClick={() => resolveConflict(row.position, "server")} className="rounded-md border border-amber-300 bg-white px-2 py-1 font-medium hover:bg-amber-100">Pakai versi terbaru</button>
                        <button type="button" onClick={() => resolveConflict(row.position, "local")} className="rounded-md bg-[#0F766E] px-2 py-1 font-medium text-white hover:bg-[#115E59]">Pertahankan tulisanku</button>
                      </div>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((row) => (
          <div key={row.position} className="rounded-2xl border border-[#E7E2D9] bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="inline-flex size-7 items-center justify-center rounded-full bg-[#F3EFE6] text-xs font-bold text-[#1F2937]">{row.position}</span>
              {row.lastEditedByOther && <span className="text-[11px] text-[#9CA3AF]">diedit oleh {row.lastEditedByOther}</span>}
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6B7280]" htmlFor={`gp-brand-m-${row.position}`}>Nama Merk</label>
                <input id={`gp-brand-m-${row.position}`} value={row.brand} disabled={readOnly} onChange={(e) => updateField(row.position, "brand", e.target.value)} placeholder="mis. Chitato Sapi Panggang" maxLength={80}
                  className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6B7280]" htmlFor={`gp-comp-m-${row.position}`}>Catat Komposisi (dari label kemasan)</label>
                <textarea id={`gp-comp-m-${row.position}`} value={row.composition} disabled={readOnly} onChange={(e) => updateField(row.position, "composition", e.target.value)} placeholder="salin dari label kemasan" maxLength={1000} rows={3}
                  className="w-full resize-y rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#6B7280]" htmlFor={`gp-add-m-${row.position}`}>Zat Aditif yang Ditemukan (pisahkan koma)</label>
                <textarea id={`gp-add-m-${row.position}`} value={row.additivesRaw} disabled={readOnly} onChange={(e) => updateField(row.position, "additivesRaw", e.target.value)} placeholder="mis. MSG, tartrazin, natrium benzoat" maxLength={500} rows={2}
                  className="w-full resize-y rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15" />
              </div>
              {row.conflict && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-900">
                  <p className="font-medium">Konflik versi (baris ini juga diedit anggota lain).</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" onClick={() => resolveConflict(row.position, "server")} className="rounded-md border border-amber-300 bg-white px-2 py-1 font-medium">Pakai versi terbaru</button>
                    <button type="button" onClick={() => resolveConflict(row.position, "local")} className="rounded-md bg-[#0F766E] px-2 py-1 font-medium text-white">Pertahankan tulisanku</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {!validation.ok && (
        <p className="text-sm text-amber-700" role="status" aria-live="polite">{validation.message}</p>
      )}
      {saveMsg && <p className="text-xs text-[#6B7280]" aria-live="polite">{saveMsg}</p>}
    </div>
  );
}
