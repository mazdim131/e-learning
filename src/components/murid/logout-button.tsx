"use client";

import { LogOut, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function MuridLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", cache: "no-store" });
    } catch {
      // tetap lanjut redirect
    } finally {
      router.replace("/login");
      router.refresh();
      // fallback keras jika router macet
      setTimeout(() => { window.location.href = "/login"; }, 800);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex w-fit items-center gap-2 self-start rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#737A80] hover:text-[#DC1E4C] disabled:opacity-60"
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : <LogOut className="size-4" />}
      {loading ? "Keluar..." : "Keluar"}
    </button>
  );
}
