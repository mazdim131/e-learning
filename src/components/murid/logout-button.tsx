"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function MuridLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex w-fit items-center gap-2 self-start rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#737A80] hover:text-[#DC1E4C] disabled:opacity-60"
    >
      <LogOut className="size-4" /> {loading ? "Keluar..." : "Keluar"}
    </button>
  );
}
