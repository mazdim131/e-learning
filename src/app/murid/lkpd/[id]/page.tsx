import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/server";
import { getLkpdById } from "@/lib/content/lkpd";
import LkpdPlayer from "./lkpd-player";
import { getSessionControlsAction } from "@/app/guru/kelas/session-actions";
import { prisma } from "@/lib/db";
import Link from "next/link";
import { getActiveContent } from "@/lib/content/store";

export const instant = false;

export default async function MuridLkpdPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(["murid"]);
  const { id } = await params;
  const fallback = getLkpdById(id);
  if (!fallback) notFound();

  const [controls, membership, active] = await Promise.all([
    getSessionControlsAction().catch(() => [] as { id: string; isOpen: boolean }[]),
    prisma.classMember.findFirst({
      where: { studentId: user.id },
      select: { groupName: true, classId: true, class: { select: { name: true } } },
      orderBy: { joinedAt: "desc" },
    }),
    getActiveContent<any>("lkpd", id).catch(() => null),
  ]);

  const lkpd = (active?.payload as any) ?? fallback;
  const contentVersion = active?.version ?? 0;

  const isOpen = controls.find((c) => c.id === id)?.isOpen ?? true;
  if (!isOpen) {
    return (
      <main className="min-h-dvh bg-[#F7F2E9] px-4 py-10">
        <div className="mx-auto max-w-lg rounded-2xl border border-[#E5DCD3] bg-white p-6 text-center">
          <h1 className="text-lg font-semibold text-[#202938]">Sesi Ditutup</h1>
          <p className="mt-2 text-sm text-[#737A80]">{lkpd.meta?.title ?? fallback.meta.title} sedang ditutup oleh guru. Silakan kembali saat sesi dibuka.</p>
          <Link href="/murid/dashboard" className="mt-4 inline-flex rounded-xl bg-[#1B6463] px-4 py-2 text-sm font-semibold text-white">Kembali ke Dashboard</Link>
        </div>
      </main>
    );
  }

  const kelas = membership?.class.name ?? "";
  const kelompok = membership?.groupName ?? "";
  const classId = membership?.classId?.toString() ?? "";

  return (
    <LkpdPlayer
      user={{ id: user.id.toString(), name: user.fullName }}
      kelas={kelas}
      kelompok={kelompok}
      classId={classId}
      lkpdId={id}
      meta={lkpd.meta ?? fallback.meta}
      content={lkpd}
      screens={(lkpd.screens ?? fallback.screens) as any}
      contentVersion={contentVersion}
    />
  );
}
