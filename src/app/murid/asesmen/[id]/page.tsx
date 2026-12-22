import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import AsesmenClient, { type QuestionRow } from "./asesmen-client";

export const instant = false;

export default async function MuridAsesmenPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireRole(["murid"]);
  const { id } = await params;

  let assessmentId: bigint;
  try { assessmentId = BigInt(id); } catch { notFound(); }

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: {
      module: { select: { title: true, schoolId: true } },
      items: { orderBy: { orderNo: "asc" } },
    },
  });

  if (!assessment) notFound();
  // only published visible to students
  if (assessment.status !== "published") notFound();
  if (user.schoolId && assessment.module.schoolId && user.schoolId !== assessment.module.schoolId) notFound();

  const attempt = await prisma.assessmentAttempt.findUnique({
    where: { assessmentId_studentId_attemptNo: { assessmentId, studentId: user.id, attemptNo: 1 } },
    select: { answers: true, submittedAt: true, totalScore: true },
  });

  const questions: QuestionRow[] = assessment.items.map((it) => ({
    id: it.id.toString(),
    question: it.question,
    questionType: it.questionType,
    options: Array.isArray(it.options) ? it.options.filter((x): x is string => typeof x === "string") : [],
    orderNo: it.orderNo,
  }));

  const answers = (attempt?.answers && typeof attempt.answers === "object" && !Array.isArray(attempt.answers))
    ? (attempt.answers as Record<string, unknown>)
    : {};

  const initialAnswers: Record<string, string> = {};
  for (const [k, v] of Object.entries(answers)) {
    if (typeof v === "string") initialAnswers[k] = v;
  }

  return (
    <main className="min-h-dvh bg-[#F7F2E9] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-medium text-[#1B6463]">Assessment</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#202938]">{assessment.module.title}</h1>
            <p className="mt-1 text-sm text-[#737A80]">
              {assessment.type ?? "tugas"} · {assessment.phase ?? "-"}
            </p>
          </div>
          <Link href="/murid/dashboard" className="inline-flex w-fit rounded-xl border border-[#E5DCD3] bg-white px-3 py-2 text-sm text-[#374151] hover:bg-[#FAF8F4]">
            Kembali
          </Link>
        </div>

        <AsesmenClient
          assessmentId={assessment.id.toString()}
          questions={questions}
          initialAnswers={initialAnswers}
          submittedAt={attempt?.submittedAt?.toISOString() ?? null}
        />
      </div>
    </main>
  );
}
