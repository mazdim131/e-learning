"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function createAssessmentAction(input: {
  moduleId: string;
  type: string;
  phase: string;
}) {
  const user = await requireRole(["guru"]);
  const moduleIdStr = clean(input.moduleId, 30);
  const type = clean(input.type, 50) || "tugas";
  const phaseRaw = clean(input.phase, 30) || "formative";
  const allowedPhases = new Set(["pretest", "posttest", "formative", "summative"]);
  const phase = allowedPhases.has(phaseRaw) ? phaseRaw : "formative";

  if (!moduleIdStr) return { ok: false as const, error: "Pilih modul terlebih dahulu." };

  let moduleId: bigint;
  try { moduleId = BigInt(moduleIdStr); } catch { return { ok: false as const, error: "Modul tidak valid." }; }

  const mod = await prisma.module.findUnique({ where: { id: moduleId }, select: { id: true, ownerId: true } });
  if (!mod || mod.ownerId !== user.id) return { ok: false as const, error: "Modul tidak ditemukan." };

  await prisma.assessment.create({
    data: {
      moduleId,
      openedBy: user.id,
      type,
      phase,
      status: "draft",
    },
  });

  revalidatePath("/guru/tugas");
  revalidatePath("/guru/dashboard");
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}

export async function updateAssessmentStatusAction(input: { id: string; status: string }) {
  const user = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  const status = clean(input.status, 30);
  if (!id || !status) return { ok: false as const, error: "Data tidak valid." };

  let assessmentId: bigint;
  try { assessmentId = BigInt(id); } catch { return { ok: false as const, error: "ID tidak valid." }; }

  const a = await prisma.assessment.findUnique({ where: { id: assessmentId }, select: { id: true, module: { select: { ownerId: true } } } });
  if (!a || a.module.ownerId !== user.id) return { ok: false as const, error: "Assessment tidak ditemukan." };

  await prisma.assessment.update({ where: { id: assessmentId }, data: { status } });
  revalidatePath("/guru/tugas");
  revalidatePath("/guru/dashboard");
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}

export async function deleteAssessmentAction(input: { id: string }) {
  const user = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  let assessmentId: bigint;
  try { assessmentId = BigInt(id); } catch { return { ok: false as const, error: "ID tidak valid." }; }

  const a = await prisma.assessment.findUnique({ where: { id: assessmentId }, select: { id: true, module: { select: { ownerId: true } } } });
  if (!a || a.module.ownerId !== user.id) return { ok: false as const, error: "Assessment tidak ditemukan." };

  try {
    // Hapus data turunan dulu agar tidak kena FK constraint (violations/attempts/items).
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`DELETE FROM assessment_violations WHERE assessment_id = ${assessmentId}`.catch(() => {});
      await tx.assessmentAttempt.deleteMany({ where: { assessmentId } });
      await tx.assessmentItem.deleteMany({ where: { assessmentId } });
      await tx.assessment.delete({ where: { id: assessmentId } });
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Gagal menghapus assessment.";
    return { ok: false as const, error: msg };
  }

  revalidatePath("/guru/tugas");
  revalidatePath("/guru/dashboard");
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}
