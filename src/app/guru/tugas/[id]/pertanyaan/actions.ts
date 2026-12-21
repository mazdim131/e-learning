"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

function clean(value: unknown, max = 4000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function assertOwnedAssessment(assessmentId: bigint, teacherId: bigint) {
  const a = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, module: { select: { ownerId: true } } },
  });
  if (!a || a.module.ownerId !== teacherId) throw new Error("FORBIDDEN");
  return a;
}

export async function addQuestionAction(input: {
  assessmentId: string;
  question: string;
  questionType: string;
  options?: string[];
}) {
  const user = await requireRole(["guru"]);
  const question = clean(input.question, 4000);
  const questionType = clean(input.questionType, 30) || "essay";
  if (!question) return { ok: false as const, error: "Pertanyaan wajib diisi." };

  let assessmentId: bigint;
  try { assessmentId = BigInt(input.assessmentId); } catch { return { ok: false as const, error: "Assessment tidak valid." }; }

  try {
    await assertOwnedAssessment(assessmentId, user.id);
  } catch {
    return { ok: false as const, error: "Assessment tidak ditemukan." };
  }

  const last = await prisma.assessmentItem.findFirst({
    where: { assessmentId },
    orderBy: { orderNo: "desc" },
    select: { orderNo: true },
  });
  const orderNo = (last?.orderNo ?? 0) + 1;

  const options = Array.isArray(input.options)
    ? input.options.map((o) => clean(o, 500)).filter(Boolean)
    : [];

  await prisma.assessmentItem.create({
    data: {
      assessmentId,
      question,
      questionType,
      options: options.length > 0 ? (options as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
      orderNo,
    },
  });

  revalidatePath(`/guru/tugas/${input.assessmentId}/pertanyaan`);
  revalidatePath("/guru/tugas");
  return { ok: true as const };
}

export async function updateQuestionAction(input: {
  id: string;
  assessmentId: string;
  question: string;
  questionType: string;
  options?: string[];
}) {
  const user = await requireRole(["guru"]);
  const question = clean(input.question, 4000);
  const questionType = clean(input.questionType, 30) || "essay";
  if (!question) return { ok: false as const, error: "Pertanyaan wajib diisi." };

  let id: bigint; let assessmentId: bigint;
  try { id = BigInt(input.id); assessmentId = BigInt(input.assessmentId); } catch { return { ok: false as const, error: "Data tidak valid." }; }

  try { await assertOwnedAssessment(assessmentId, user.id); } catch { return { ok: false as const, error: "Assessment tidak ditemukan." }; }

  const item = await prisma.assessmentItem.findUnique({ where: { id }, select: { id: true, assessmentId: true } });
  if (!item || item.assessmentId !== assessmentId) return { ok: false as const, error: "Pertanyaan tidak ditemukan." };

  const options = Array.isArray(input.options)
    ? input.options.map((o) => clean(o, 500)).filter(Boolean)
    : [];

  await prisma.assessmentItem.update({
    where: { id },
    data: {
      question,
      questionType,
      options: options.length > 0 ? (options as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
    },
  });

  revalidatePath(`/guru/tugas/${input.assessmentId}/pertanyaan`);
  return { ok: true as const };
}

export async function deleteQuestionAction(input: { id: string; assessmentId: string }) {
  const user = await requireRole(["guru"]);
  let id: bigint; let assessmentId: bigint;
  try { id = BigInt(input.id); assessmentId = BigInt(input.assessmentId); } catch { return { ok: false as const, error: "Data tidak valid." }; }

  try { await assertOwnedAssessment(assessmentId, user.id); } catch { return { ok: false as const, error: "Assessment tidak ditemukan." }; }

  const item = await prisma.assessmentItem.findUnique({ where: { id }, select: { id: true, assessmentId: true } });
  if (!item || item.assessmentId !== assessmentId) return { ok: false as const, error: "Pertanyaan tidak ditemukan." };

  await prisma.assessmentItem.delete({ where: { id } });
  revalidatePath(`/guru/tugas/${input.assessmentId}/pertanyaan`);
  revalidatePath("/guru/tugas");
  return { ok: true as const };
}
