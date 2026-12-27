"use client";

import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { usePathname } from "next/navigation";

type PopupState = { title: string; message: string; tone: "warn" | "danger" | "success" } | null;

export function ViolationGuard() {
  const pathname = usePathname();
  const [popup, setPopup] = React.useState<PopupState>(null);
  const audioCtxRef = React.useRef<AudioContext | null>(null);
  const lastAtRef = React.useRef(0);

  const playSound = React.useCallback((tone: "warn" | "danger" | "success") => {
    try {
      const Ctx = (window.AudioContext || (window as any).webkitAudioContext);
      if (!Ctx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new Ctx();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") { void ctx.resume().catch(() => {}); }
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.16, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(tone === "success" ? 740 : tone === "warn" ? 520 : 880, now);
      osc.frequency.setValueAtTime(tone === "success" ? 988 : tone === "warn" ? 420 : 660, now + 0.15);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.35);
    } catch { /* ignore */ }
  }, []);

  const show = React.useCallback((title: string, message: string, tone: "warn" | "danger" | "success" = "danger") => {
    const now = Date.now();
    if (now - lastAtRef.current < 300) return;
    lastAtRef.current = now;
    playSound(tone);
    setPopup({ title, message, tone });
  }, [playSound]);

  React.useEffect(() => {
    // LKPD player already has its own violation/popup handler.
    if (pathname.startsWith("/murid/lkpd/")) return;

    const blockedKeys = new Set(["a", "c", "v", "x"]);
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      if (!blockedKeys.has(key)) return;
      e.preventDefault();
      const action = key === "a" ? "Select All (Ctrl+A)" : key === "c" ? "Copy (Ctrl+C)" : key === "v" ? "Paste (Ctrl+V)" : "Cut (Ctrl+X)";
      show("Pelanggaran: Shortcut Diblokir", `${action} tidak diizinkan.`, "danger");
    };
    const onCopy = (e: ClipboardEvent) => { e.preventDefault(); show("Pelanggaran: Copy Diblokir", "Menyalin (copy) tidak diizinkan.", "danger"); };
    const onCut = (e: ClipboardEvent) => { e.preventDefault(); show("Pelanggaran: Cut Diblokir", "Memotong (cut) tidak diizinkan.", "danger"); };
    const onPaste = (e: ClipboardEvent) => { e.preventDefault(); show("Pelanggaran: Paste Diblokir", "Menempel (paste) tidak diizinkan.", "danger"); };
    const onContextMenu = (e: MouseEvent) => { e.preventDefault(); show("Pelanggaran: Klik Kanan Diblokir", "Klik kanan/menu konteks dinonaktifkan.", "warn"); };
    const onVisibility = () => {
      if (document.hidden) return;
      // when returning visible, warn
      show("Peringatan Fokus", "Kamu terdeteksi berpindah/keluar halaman. Tetap fokus di halaman ini.", "warn");
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("copy", onCopy);
    document.addEventListener("cut", onCut);
    document.addEventListener("paste", onPaste);
    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("cut", onCut);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [show, pathname]);

  if (!popup) return null;
  const toneStyles = popup.tone === "success"
    ? { box: "border-emerald-200", icon: "bg-emerald-100 text-emerald-700", title: "text-emerald-700" }
    : popup.tone === "warn"
      ? { box: "border-amber-200", icon: "bg-amber-100 text-amber-700", title: "text-amber-800" }
      : { box: "border-red-200", icon: "bg-red-100 text-red-700", title: "text-red-700" };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-label="Notifikasi">
      <div className={`w-full max-w-md rounded-2xl border ${toneStyles.box} bg-white p-5 shadow-2xl`}>
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 rounded-full p-2 ${toneStyles.icon}`}>
            <AlertTriangle className="size-5" />
          </div>
          <div className="min-w-0">
            <p className={`text-base font-semibold ${toneStyles.title}`}>{popup.title}</p>
            <p className="mt-1 text-sm text-[#374151]">{popup.message}</p>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={() => setPopup(null)} className="rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#115E59]">
            Saya Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
