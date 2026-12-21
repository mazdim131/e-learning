"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

function clean(value: unknown, max = 5000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function submitAssessmentAnswersAction(input: {
  assessmentId: string;
  answers: Record<string, string>;
}) {
  const user = await requireRole(["murid"]);

  let assessmentId: bigint;
  try {
    assessmentId = BigInt(input.assessmentId);
  } catch {
    return { ok: false as const, error: "Assessment tidak valid." };
  }

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: {
      id: true,
      status: true,
      module: { select: { schoolId: true } },
      items: { select: { id: true } },
    },
  });

  if (!assessment) return { ok: false as const, error: "Assessment tidak ditemukan." };
  if (assessment.status !== "published") {
    return { ok: false as const, error: "Assessment belum dipublikasikan atau sudah ditutup." };
  }
  // school scope check (if both have school)
  if (user.schoolId && assessment.module.schoolId && user.schoolId !== assessment.module.schoolId) {
    return { ok: false as const, error: "Anda tidak memiliki akses ke assessment ini." };
  }

  const allowedIds = new Set(assessment.items.map((it) => it.id.toString()));
  const sanitized: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.answers ?? {})) {
    if (!allowedIds.has(k)) continue;
    const val = clean(v, 5000);
    if (val) sanitized[k] = val;
  }

  const existing = await prisma.assessmentAttempt.findUnique({
    where: { assessmentId_studentId_attemptNo: { assessmentId, studentId: user.id, attemptNo: 1 } },
    select: { id: true },
  });

  const payload = sanitized as unknown as Prisma.InputJsonValue;
  if (existing) {
    await prisma.assessmentAttempt.update({
      where: { id: existing.id },
      data: { answers: payload, submittedAt: new Date() },
    });
  } else {
    await prisma.assessmentAttempt.create({
      data: {
        assessmentId,
        studentId: user.id,
        attemptNo: 1,
        answers: payload,
        submittedAt: new Date(),
      },
    });
  }

  revalidatePath(`/murid/asesmen/${input.assessmentId}`);
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}
