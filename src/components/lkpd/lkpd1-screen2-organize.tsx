"use client";

import * as React from "react";
import { Plus, LoaderCircle, CheckCircle2, Send, Eye } from "lucide-react";

type RoleRow = { position: number; roleLabel: string; memberUserId: string | null; isDefault: boolean };

type WorkState = {
  draft: any;
  draftVersion: number;
  published: any;
  publishedVersion: number;
  publishedAt: string | null;
  publishedBy: string | null;
  access: {
    isTeacher: boolean; isMember: boolean; isFiller: boolean;
    fillerUserId: string | null; fillerName: string | null; groupName: string;
    members: { id: string; name: string }[];
  } | null;
};

const DEFAULT_ROLES = [
  "Pembaca Label & Komposisi",
  "Pencari Kode INS & Golongan",
  "Pencatat Data & Grafik",
  "Juru Bicara / Presenter",
];

function defaultRoles(): RoleRow[] {
  return DEFAULT_ROLES.map((roleLabel, i) => ({ position: i + 1, roleLabel, memberUserId: null, isDefault: true }));
}

function normalizeRoles(input: any): RoleRow[] {
  if (!Array.isArray(input) || input.length === 0) return defaultRoles();
  const rows = input.map((r: any, i: number) => ({
    position: Number(r.position) || i + 1,
    roleLabel: String(r.roleLabel ?? r.role_label ?? "").slice(0, 120) || `Peran ${i + 1}`,
    memberUserId: r.memberUserId ? String(r.memberUserId) : (r.member_user_id ? String(r.member_user_id) : null),
    isDefault: !!r.isDefault || i < 4,
  }));
  // ensure 4 defaults exist
  for (let i = 0; i < 4; i++) {
    if (!rows.find((r) => r.position === i + 1)) rows.push({ position: i + 1, roleLabel: DEFAULT_ROLES[i], memberUserId: null, isDefault: true });
  }
  return rows.sort((a, b) => a.position - b.position);
}

export type OrganizeState = {
  roles: RoleRow[];
  rumusan: string;
  isFiller: boolean;
  isReadOnly: boolean;
  hasPublishedComplete: boolean;
  hasUnsentChanges: boolean;
};

export default function Lkpd1Screen2Organize({
  groupId,
  groupName,
  onStateChange,
  productsValid,
}: {
  groupId: string;
  groupName: string;
  onStateChange?: (s: OrganizeState) => void;
  productsValid: boolean;
}) {
  const [loading, setLoading] = React.useState(true);
  const [work, setWork] = React.useState<WorkState | null>(null);
  const [roles, setRoles] = React.useState<RoleRow[]>(defaultRoles());
  const [rumusan, setRumusan] = React.useState("");
  const [saveState, setSaveState] = React.useState<"idle" | "saving" | "saved">("idle");
  const [publishState, setPublishState] = React.useState<"idle" | "publishing" | "published" | "error">("idle");
  const [msg, setMsg] = React.useState("");
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const dirtyRef = React.useRef(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = React.useRef<string>("");

  const access = work?.access ?? null;
  const isFiller = !!(access?.isFiller || access?.isMember || access?.isTeacher);
  const isReadOnly = false;
  const members = access?.members ?? [];
  const onStateChangeRef = React.useRef(onStateChange);
  React.useEffect(() => { onStateChangeRef.current = onStateChange; }, [onStateChange]);
  const productsValidRef = React.useRef(productsValid);
  React.useEffect(() => { productsValidRef.current = productsValid; }, [productsValid]);

  const lastEmitKeyRef = React.useRef("");
  const emitState = React.useCallback((nextRoles: RoleRow[], nextRumusan: string, w: WorkState | null, dirty: boolean) => {
    const published = w?.published as any;
    const pubRoles = normalizeRoles(published?.roles ?? defaultRoles());
    const pubRumusan = String(published?.rumusan ?? "");
    const pubComplete = pubRoles.slice(0, 4).every((r) => r.memberUserId) && pubRumusan.trim().length >= 10 && productsValidRef.current;
    const canWrite = !!(w?.access?.isFiller || w?.access?.isMember || w?.access?.isTeacher);
    const payload = {
      isFiller: canWrite,
      isReadOnly: !canWrite && !!w?.access, // read-only only when we know access and it's not writable
      hasPublishedComplete: pubComplete,
      hasUnsentChanges: dirty,
      rolesOk: nextRoles.slice(0, 4).every((r) => r.memberUserId),
      rumusanOk: nextRumusan.trim().length >= 10,
    };
    const key = JSON.stringify(payload);
    if (key === lastEmitKeyRef.current) return;
    lastEmitKeyRef.current = key;
    onStateChangeRef.current?.({
      roles: nextRoles, rumusan: nextRumusan, ...payload,
    });
  }, []);

  const emitStateRef = React.useRef(emitState);
  React.useEffect(() => { emitStateRef.current = emitState; }, [emitState]);

  const load = React.useCallback(async () => {
    if (!groupId) {
      setLoading(false);
      setLoadError("Data kelompok belum lengkap (kelas/kelompok tidak ditemukan).");
      emitStateRef.current(defaultRoles(), "", null, false);
      return;
    }
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/work/l1.s2`, { cache: "no-store" });
      if (!res.ok) {
        setLoading(false);
        setLoadError(res.status === 403 ? "Akses ditolak / akun belum terdaftar di kelompok ini." : `Gagal memuat data (HTTP ${res.status}).`);
        emitStateRef.current(rolesRef.current, rumusanRef.current, workRef.current, false);
        return;
      }
      const data = await res.json() as WorkState;
      setWork(data);
      const source = ((data.access?.isFiller || data.access?.isMember || data.access?.isTeacher) ? (data.draft ?? data.published) : data.published) as any;
      const nextRoles = normalizeRoles(source?.roles);
      const nextRumusan = String(source?.rumusan ?? "");
      // Jangan timpa input lokal yang sedang diedit/belum tersimpan.
      if (!dirtyRef.current) {
        setRoles(nextRoles);
        setRumusan(nextRumusan);
        lastSavedRef.current = JSON.stringify({ roles: nextRoles, rumusan: nextRumusan });
        emitStateRef.current(nextRoles, nextRumusan, data, false);
      } else {
        emitStateRef.current(rolesRef.current, rumusanRef.current, data, true);
      }
      setLoadError(null);
    } catch {
      // network/dev-server hiccup; keep local defaults
      setLoadError("Gagal memuat data dari server. Coba refresh halaman.");
      emitStateRef.current(rolesRef.current, rumusanRef.current, workRef.current, false);
    } finally { setLoading(false); }
  }, [groupId]);

  React.useEffect(() => {
    void load();
    if (!groupId) return;
    const t = setInterval(() => { void load(); }, 8000);
    return () => clearInterval(t);
  }, [groupId, load]);

  const saveDraft = React.useCallback(async (nextRoles: RoleRow[], nextRumusan: string) => {
    if (!groupId || !isFiller) return;
    const payload = JSON.stringify({ roles: nextRoles, rumusan: nextRumusan });
    if (payload === lastSavedRef.current) { setSaveState("saved"); dirtyRef.current = false; return; }
    setSaveState("saving");
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/work/l1.s2/draft`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: { roles: nextRoles, rumusan: nextRumusan }, baseVersion: work?.draftVersion }),
      });
      const d = await res.json().catch(() => ({} as any));
      if (!res.ok) throw new Error((d as any)?.error || `HTTP ${res.status}`);
      setWork((w) => w ? { ...w, draftVersion: (d as any).draftVersion ?? w.draftVersion } : w);
      lastSavedRef.current = payload;
      dirtyRef.current = false;
      setSaveState("saved");
    } catch (e: any) { setSaveState("idle"); setMsg(`Gagal menyimpan draf. ${e?.message || ""}`.trim()); }
  }, [groupId, isFiller, work?.draftVersion]);

  const scheduleSave = (nextRoles: RoleRow[], nextRumusan: string) => {
    if (!isFiller) return;
    dirtyRef.current = true;
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => { void saveDraft(nextRoles, nextRumusan); }, 1500);
  };

  const rolesRef = React.useRef(roles);
  const rumusanRef = React.useRef(rumusan);
  React.useEffect(() => { rolesRef.current = roles; }, [roles]);
  React.useEffect(() => { rumusanRef.current = rumusan; }, [rumusan]);
  const workRef = React.useRef(work);
  React.useEffect(() => { workRef.current = work; }, [work]);
  React.useEffect(() => {
    lastEmitKeyRef.current = "";
    emitStateRef.current(rolesRef.current, rumusanRef.current, workRef.current, dirtyRef.current);
  }, [productsValid]);
  const saveDraftRef = React.useRef(saveDraft);
  React.useEffect(() => { saveDraftRef.current = saveDraft; }, [saveDraft]);

  React.useEffect(() => {
    const onHide = () => { if (dirtyRef.current) void saveDraftRef.current(rolesRef.current, rumusanRef.current); };
    const onVis = () => { if (document.visibilityState === "hidden") onHide(); };
    window.addEventListener("beforeunload", onHide);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("beforeunload", onHide);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const updateRoles = (next: RoleRow[]) => { setRoles(next); emitState(next, rumusan, work, true); scheduleSave(next, rumusan); };
  const updateRumusan = (v: string) => { const next = v.slice(0, 300); setRumusan(next); emitState(roles, next, work, true); scheduleSave(roles, next); };

  const publish = async () => {
    if (!isFiller) return;
    if (dirtyRef.current) await saveDraft(roles, rumusan);
    setPublishState("publishing");
    try {
      const res = await fetch(`/api/groups/${encodeURIComponent(groupId)}/work/l1.s2/publish`, { method: "POST" });
      if (!res.ok) throw new Error();
      const d = await res.json() as { publishedVersion?: number; publishedAt?: string; publishedBy?: string };
      setWork((w) => w ? { ...w, published: { roles, rumusan }, publishedVersion: d.publishedVersion ?? w.publishedVersion, publishedAt: d.publishedAt ?? null, publishedBy: d.publishedBy ?? null } : w);
      setPublishState("published");
      setMsg("Terkirim ke kelompok.");
      emitState(roles, rumusan, { ...(work as WorkState), published: { roles, rumusan }, publishedVersion: d.publishedVersion ?? 1, publishedAt: d.publishedAt ?? null, publishedBy: d.publishedBy ?? null }, false);
    } catch { setPublishState("error"); setMsg("Gagal mengirim ke kelompok."); }
  };

  const addRole = () => {
    if (isReadOnly) return;
    const max = Math.max(6, members.length + 2);
    if (roles.length >= max) return;
    const next = [...roles, { position: roles.length + 1, roleLabel: "", memberUserId: null, isDefault: false }];
    updateRoles(next);
  };
  const removeRole = (pos: number) => {
    if (isReadOnly) return;
    const row = roles.find((r) => r.position === pos);
    if (!row || row.isDefault) return;
    updateRoles(roles.filter((r) => r.position !== pos).map((r, i) => ({ ...r, position: i + 1 })));
  };

  const statusLabel = publishState === "publishing" ? "Mengirim..." : dirtyRef.current ? "Ada perubahan yang belum dikirim" : (work?.publishedVersion ? `Terkirim ${work.publishedAt ? new Date(work.publishedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : ""}` : "Draf belum dikirim");
  const noPublishedYet = !work?.publishedVersion;

  return (
    <div className="space-y-5">
      {loadError ? <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{loadError}</div> : null}
      {/* Seksi 1 */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold text-[#1F2937]">1. Pembagian Peran Anggota Kelompok (Isi Peran &amp; Nama Murid)</p>
          {isFiller && <button type="button" onClick={addRole} className="inline-flex items-center gap-2 rounded-xl border border-[#D7DCE3] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F8FAFC]"><Plus className="size-4" /> Tambah Anggota</button>}
        </div>
        <div className="overflow-hidden rounded-2xl border border-[#E7E2D9] bg-white">
          <div className="grid grid-cols-[1fr_1fr] bg-[#F8F7F4] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#6B7280]">
            <div className="border-b border-[#E7E2D9] px-4 py-3">Peran dalam Kelompok</div>
            <div className="border-b border-[#E7E2D9] px-4 py-3">Nama Murid</div>
          </div>
          {roles.map((r) => (
            <div key={r.position} className="grid grid-cols-1 md:grid-cols-[1fr_1fr] border-b border-[#EFEAE2] last:border-b-0">
              <div className="px-3 py-3">
                <label className="sr-only" htmlFor={`role-${r.position}`}>Peran {r.position}</label>
                <input id={`role-${r.position}`} value={r.roleLabel} disabled={isReadOnly || r.isDefault} onChange={(e) => updateRoles(roles.map((x) => x.position === r.position ? { ...x, roleLabel: e.target.value.slice(0, 120) } : x))} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
              </div>
              <div className="px-3 py-3 flex items-center gap-2">
                <label className="sr-only" htmlFor={`member-${r.position}`}>Nama murid untuk peran {r.position}</label>
                <select id={`member-${r.position}`} value={r.memberUserId ?? ""} disabled={isReadOnly} onChange={(e) => updateRoles(roles.map((x) => x.position === r.position ? { ...x, memberUserId: e.target.value || null } : x))} className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]">
                  <option value="">Pilih anggota...</option>
                  {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
                {!r.isDefault && isFiller && <button type="button" onClick={() => removeRole(r.position)} className="shrink-0 rounded-lg px-2 py-2 text-xs text-red-600 hover:bg-red-50">Hapus</button>}
              </div>
            </div>
          ))}
        </div>
        {isFiller && roles.slice(0,4).some((r)=>!r.memberUserId) && <p className="text-xs text-amber-700">Lengkapi nama murid untuk setiap peran bawaan.</p>}
      </div>

      {/* Seksi 2 */}
      <div className="space-y-2">
        <p className="text-sm font-bold text-[#1F2937]">2. Rumusan Pertanyaan Penyelidikan Kelompok</p>
        <label className="sr-only" htmlFor="rumusan-kelompok">Rumusan pertanyaan penyelidikan kelompok</label>
        <textarea id="rumusan-kelompok" value={rumusan} disabled={isReadOnly} onChange={(e) => updateRumusan(e.target.value)} rows={4} maxLength={300} placeholder="mis. Zat aditif apa saja yang ada pada jajanan kami dan apa fungsinya?" className="w-full rounded-xl border border-[#E7E2D9] bg-white px-3 py-3 text-sm outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:bg-[#FAFAF8] disabled:text-[#6B7280]" />
        <div className="flex justify-between text-[11px] text-[#6B7280]"><span>{rumusan.trim().length < 10 && isFiller ? "Minimal 10 karakter." : ""}</span><span>{rumusan.length}/300</span></div>
      </div>

      {msg && <p className="text-xs text-[#6B7280]" aria-live="polite">{msg}</p>}
    </div>
  );
}
