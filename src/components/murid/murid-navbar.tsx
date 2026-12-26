"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronDown, FlaskConical, Lock, Maximize2, Menu } from "lucide-react";
import { MuridLogoutButton } from "@/components/murid/logout-button";

type SessionControl = { id: string; isOpen: boolean };

type Props = {
  userName: string;
  sessionControls: SessionControl[];
};

const LKPD_ITEMS = [
  { id: "lkpd-1", label: "LKPD 1", href: "/murid/lkpd/lkpd-1" },
  { id: "lkpd-2", label: "LKPD 2", href: "/murid/lkpd/lkpd-2" },
  { id: "lkpd-3", label: "LKPD 3", href: "/murid/lkpd/lkpd-3" },
  { id: "lkpd-4", label: "LKPD 4", href: "/murid/lkpd/lkpd-4" },
] as const;

const TEST_ITEMS = [
  { id: "pretest", label: "Pretest", href: "/murid/pretest" },
  { id: "posttest", label: "Posttest", href: "/murid/pretest" },
] as const;

function isOpen(controls: SessionControl[], id: string, fallback: boolean) {
  const found = controls.find((c) => c.id === id);
  return found ? !!found.isOpen : fallback;
}

export function MuridNavbar({ userName, sessionControls }: Props) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = React.useState<string | null>(null);
  const [showFsReminder, setShowFsReminder] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const open = openPath === pathname;

  const lkpdMatch = pathname.match(/\/murid\/lkpd\/(lkpd-\d+)/);
  const currentLkpdId = lkpdMatch?.[1] ?? null;
  const onKartuInfoPage = pathname.startsWith("/murid/kartu-info/");

  React.useEffect(() => {
    const sync = () => {
      const fs = !!document.fullscreenElement;
      setShowFsReminder(!fs);
    };
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  React.useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setOpenPath(null);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const requestFs = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    } catch {
      // ignore
    }
  };

  const markInternalNav = () => {
    try { sessionStorage.setItem("eduguru_internal_nav", String(Date.now())); } catch {}
  };

  const currentLabel = currentLkpdId
    ? LKPD_ITEMS.find((x) => x.id === currentLkpdId)?.label ?? "Pilih LKPD"
    : onKartuInfoPage
      ? "Kartu Info"
      : "Pilih Aktivitas";

  return (
    <header className="sticky top-0 z-50 border-b border-[#E7E2D9] bg-[#FFFFFF]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={currentLkpdId ? `/murid/lkpd/${currentLkpdId}` : "/murid/lkpd/lkpd-1"} className="flex items-center gap-2" onClick={markInternalNav}>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-[0_6px_16px_-8px_rgba(15,118,110,0.6)]">
              <FlaskConical className="size-4" />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold text-[#1F2937]">E-Modul IPA</p>
              <p className="truncate text-[11px] text-[#6B7280]">Calm Focus Lab</p>
            </div>
          </Link>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpenPath((prev) => (prev === pathname ? null : pathname))}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2 text-sm font-medium text-[#1F2937] hover:border-[#B9D8D2] hover:bg-white"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <Menu className="size-4 text-[#0F766E]" />
              <span className="max-w-[140px] truncate">{currentLabel}</span>
              <ChevronDown className={`size-4 text-[#6B7280] transition ${open ? "rotate-180" : ""}`} />
            </button>

            {open ? (
              <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-[260px] rounded-2xl border border-[#E7E2D9] bg-white p-2 shadow-[0_18px_40px_-20px_rgba(31,41,55,0.25)]">
                <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">LKPD</p>
                {LKPD_ITEMS.map((item) => {
                  const openItem = isOpen(sessionControls, item.id, true);
                  const active = pathname === item.href;
                  if (!openItem) {
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-[#9CA3AF]">
                        <span className="inline-flex items-center gap-2"><Lock className="size-3.5" />{item.label}</span>
                        <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">Ditutup</span>
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={markInternalNav}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-[#EDF8F3] text-[#0F766E] font-medium" : "text-[#1F2937] hover:bg-[#FAF8F4]"}`}
                    >
                      <span>{item.label}</span>
                      <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-medium text-[#0F766E]">Dibuka</span>
                    </Link>
                  );
                })}

                <div className="my-2 border-t border-[#EFEAE2]" />
                <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6B7280]">Tes</p>
                {TEST_ITEMS.map((item) => {
                  const openItem = isOpen(sessionControls, item.id, item.id === "pretest");
                  const active = item.id === "pretest" ? pathname === "/murid/pretest" && !pathname.includes("posttest") : false;
                  if (!openItem) {
                    return (
                      <div key={item.id} className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-[#9CA3AF]">
                        <span className="inline-flex items-center gap-2"><Lock className="size-3.5" />{item.label}</span>
                        <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-medium text-[#6B7280]">Ditutup</span>
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      onClick={markInternalNav}
                      className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-[#EDF8F3] text-[#0F766E] font-medium" : "text-[#1F2937] hover:bg-[#FAF8F4]"}`}
                    >
                      <span>{item.label}</span>
                      <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-medium text-[#0F766E]">Dibuka</span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {currentLkpdId ? (
            <Link
              href={`/murid/kartu-info/${currentLkpdId}`}
              onClick={markInternalNav}
              className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-[#B9D8D2] bg-[#EDF8F3] px-3 py-2 text-sm font-medium text-[#0F766E] hover:bg-[#E3F3EE]"
            >
              <BookOpen className="size-4" />
              Kartu Info
            </Link>
          ) : onKartuInfoPage ? (
            <span className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-[#B9D8D2] bg-[#EDF8F3] px-3 py-2 text-sm font-medium text-[#0F766E]">
              <BookOpen className="size-4" />
              Kartu Info
            </span>
          ) : null}

          <div className="hidden sm:block text-right mr-1">
            <p className="max-w-[160px] truncate text-xs font-medium text-[#1F2937]">{userName}</p>
            <p className="text-[10px] text-[#6B7280]">Murid</p>
          </div>
          <MuridLogoutButton />
        </div>
      </div>

      {/* mobile kartu info row */}
      {currentLkpdId ? (
        <div className="border-t border-[#EFEAE2] px-4 py-2 sm:hidden">
          <Link
            href={`/murid/kartu-info/${currentLkpdId}`}
            onClick={markInternalNav}
            className="inline-flex items-center gap-2 rounded-lg text-sm font-medium text-[#0F766E]"
          >
            <BookOpen className="size-4" /> Buka Kartu Info {currentLkpdId.toUpperCase().replace("-", " ")}
          </Link>
        </div>
      ) : null}

      {showFsReminder ? (
        <div className="border-t border-[#FDE68A] bg-[#FFFBEB] px-4 py-2">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[#92400E]">
              Mode layar penuh belum aktif. Untuk fokus yang lebih nyaman, aktifkan fullscreen.
            </p>
            <button
              type="button"
              onClick={requestFs}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#D97706]"
            >
              <Maximize2 className="size-3.5" /> Aktifkan Fullscreen
            </button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
