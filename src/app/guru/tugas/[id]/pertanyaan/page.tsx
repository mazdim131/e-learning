import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import PertanyaanClient, { type QuestionRow } from "./pertanyaan-client";

export const instant = false;

export default async function PertanyaanAssessmentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole(["guru"]);
  const { id } = await params;

  let assessmentId: bigint;
  try {
    assessmentId = BigInt(id);
  } catch {
    notFound();
  }

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: {
      module: { select: { title: true, ownerId: true } },
      items: { orderBy: { orderNo: "asc" } },
    },
  });

  if (!assessment || assessment.module.ownerId !== user.id) {
    notFound();
  }

  const questions: QuestionRow[] = assessment.items.map((it) => ({
    id: it.id.toString(),
    question: it.question,
    questionType: it.questionType,
    options: Array.isArray(it.options) ? (it.options.filter((x): x is string => typeof x === "string")) : [],
    orderNo: it.orderNo,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#0F766E]">Kelola Pertanyaan</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#1F2937]">{assessment.module.title}</h1>
          <p className="mt-1 text-sm text-[#6B7280]">
            Tipe: {assessment.type ?? "tugas"} · Fase: {assessment.phase ?? "-"} · Status: {assessment.status}
          </p>
        </div>
        <Link href="/guru/tugas" className="inline-flex w-fit rounded-xl border border-[#E7E2D9] bg-white px-3 py-2 text-sm text-[#374151] hover:bg-[#FAF8F4]">
          Kembali ke Tugas & Assessment
        </Link>
      </div>

      <div className="rounded-xl border border-[#DCEFEB] bg-[#F6FBFA] px-4 py-3 text-sm text-[#0F766E]">
        Atur kemunculan (draft/published/closed) ada di halaman <span className="font-medium">Tugas & Assessment</span>. Halaman ini khusus untuk mengelola pertanyaan.
      </div>

      <PertanyaanClient assessmentId={assessment.id.toString()} initialQuestions={questions} />
    </div>
  );
}
