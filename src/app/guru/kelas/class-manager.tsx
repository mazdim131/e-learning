"use client";

import * as React from "react";
import { Plus, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClassAction } from "./actions";

export type ClassRow = {
  id: string;
  name: string;
  academicYear: string | null;
  studentCount: number;
};

export function ClassManager({ initialClasses }: { initialClasses: ClassRow[] }) {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [academicYear, setAcademicYear] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const res = await createClassAction({ name, academicYear });
      if (!res.ok) {
        setNotice({ type: "err", text: res.error });
        return;
      }
      setName("");
      setAcademicYear("");
      setNotice({ type: "ok", text: `Kelas "${res.data.name}" berhasil dibuat.` });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#E7E2D9] bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#1F2937]">Kelas</h2>
          <p className="mt-1 text-sm text-[#6B7280]">Buat kelas untuk mengelompokkan murid.</p>
        </div>
        <span className="rounded-full bg-[#F3EFE6] px-2.5 py-1 text-xs font-medium text-[#6B7280]">{initialClasses.length} kelas</span>
      </div>

      {notice ? (
        <div className={`mt-4 rounded-xl border px-4 py-3 text-sm ${notice.type === "ok" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
          {notice.text}
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_220px_auto]">
        <div>
          <label className="mb-1 block text-xs font-medium text-[#6B7280]">Nama kelas</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: VII-A"
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#6B7280]">Tahun ajaran (opsional)</label>
          <input
            value={academicYear}
            onChange={(e) => setAcademicYear(e.target.value)}
            placeholder="2025/2026"
            className="w-full rounded-xl border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-2.5 text-sm outline-none focus:border-[#0F766E]"
          />
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F766E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#115E59] disabled:opacity-60 sm:w-auto">
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Plus className="size-4" />} {busy ? "Menyimpan..." : "Tambah Kelas"}
          </button>
        </div>
      </form>

      <div className="mt-4">
        {initialClasses.length === 0 ? (
          <p className="text-sm text-[#6B7280]">Belum ada kelas.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {initialClasses.map((c) => (
              <span key={c.id} className="inline-flex items-center gap-2 rounded-full border border-[#E7E2D9] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#374151]">
                <span className="font-medium text-[#1F2937]">{c.name}</span>
                {c.academicYear ? <span className="text-[#6B7280]">{c.academicYear}</span> : null}
                <span className="text-[#8A9490]">{c.studentCount} murid</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
