"use server";

import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { clampScore } from "@/lib/ennis";
import { assertTeacherOwnsAssessment, getIndicators } from "@/server/ennis";

const saveScoreSchema = z.object({
  assessmentId: z.string().min(1),
  studentId: z.string().min(1),
  indicatorId: z.string().min(1),
  score: z.number().int().min(0).max(100),
});

export async function saveIndicatorScoreAction(input: z.infer<typeof saveScoreSchema>) {
  const teacher = await requireRole(["guru"]);
  const parsed = saveScoreSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Input tidak valid." };

  const { assessmentId, studentId, indicatorId, score } = parsed.data;
  let aId: bigint; let sId: bigint;
  try { aId = BigInt(assessmentId); sId = BigInt(studentId); } catch { return { ok: false as const, error: "ID tidak valid." }; }

  // anti-IDOR: assessment must belong to teacher
  await assertTeacherOwnsAssessment(aId, teacher.id);
  // student must be active student
  const student = await prisma.user.findUnique({ where: { id: sId }, select: { id: true, role: true, isActive: true } });
  if (!student || student.role !== "student" || !student.isActive) return { ok: false as const, error: "Murid tidak valid." };

  const indicators = await getIndicators();
  const ind = indicators.find((i) => i.id === indicatorId);
  if (!ind) return { ok: false as const, error: "Indikator tidak valid." };
  const safeScore = clampScore(score, ind.maxScore);

  const existing = await prisma.assessmentAttempt.findUnique({
    where: { assessmentId_studentId_attemptNo: { assessmentId: aId, studentId: sId, attemptNo: 1 } },
    select: { id: true, scoreByIndicator: true },
  });

  const prev = (existing?.scoreByIndicator && typeof existing.scoreByIndicator === "object" && !Array.isArray(existing.scoreByIndicator))
    ? (existing.scoreByIndicator as Record<string, unknown>)
    : {};
  const nextMap: Record<string, number> = {};
  for (const [k, v] of Object.entries(prev)) {
    if (typeof v === "number") nextMap[k] = v;
  }
  nextMap[indicatorId] = safeScore;

  // compute total from known indicators
  let total = 0;
  for (const i of indicators) {
    const v = nextMap[i.id];
    total += typeof v === "number" ? clampScore(v, i.maxScore) : 0;
  }

  const jsonScore = nextMap as unknown as Prisma.InputJsonValue;

  if (existing) {
    await prisma.assessmentAttempt.update({
      where: { id: existing.id },
      data: { scoreByIndicator: jsonScore, totalScore: total, submittedAt: new Date() },
    });
  } else {
    await prisma.assessmentAttempt.create({
      data: {
        assessmentId: aId,
        studentId: sId,
        attemptNo: 1,
        scoreByIndicator: jsonScore,
        totalScore: total,
        submittedAt: new Date(),
      },
    });
  }

  return { ok: true as const, data: { score: safeScore, total } };
}
