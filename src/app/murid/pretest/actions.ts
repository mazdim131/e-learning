"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { getSessionControlsAction } from "@/app/guru/kelas/session-actions";

function clean(value: unknown, max = 5000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function findAssessmentIdForPhase(phase: "pretest" | "posttest") {
  // Prefer published ennis assessment for this phase
  const found = await prisma.assessment.findFirst({
    where: { phase, status: "published" },
    orderBy: { id: "desc" },
    select: { id: true },
  });
  return found?.id ?? null;
}

export async function loadPretestAnswersAction(phase: "pretest" | "posttest") {
  const user = await requireRole(["murid"]);
  const assessmentId = await findAssessmentIdForPhase(phase);
  if (!assessmentId) return { ok: true as const, data: { answers: {} as Record<string, string>, assessmentId: null as string | null } };

  const attempt = await prisma.assessmentAttempt.findUnique({
    where: { assessmentId_studentId_attemptNo: { assessmentId, studentId: user.id, attemptNo: 1 } },
    select: { answers: true },
  });
  const raw = (attempt?.answers && typeof attempt.answers === "object" && !Array.isArray(attempt.answers))
    ? (attempt.answers as Record<string, unknown>) : {};
  const answers: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") answers[k] = v;
  return { ok: true as const, data: { answers, assessmentId: assessmentId.toString() } };
}

export async function logPretestViolationAction(input: {
  phase: "pretest" | "posttest";
  eventType: string;
  detail?: string;
}) {
  const user = await requireRole(["murid"]);
  const phase = input.phase === "posttest" ? "posttest" : "pretest";
  const eventType = clean(input.eventType, 50);
  const allowed = new Set(["tab_hidden", "window_blur", "fullscreen_exit", "page_leave", "copy", "paste", "cut"]);
  if (!allowed.has(eventType)) return { ok: false as const, error: "Jenis pelanggaran tidak valid." };

  const assessmentId = await findAssessmentIdForPhase(phase);
  if (!assessmentId) return { ok: false as const, error: "Assessment tidak ditemukan." };

  const detail = clean(input.detail, 500) || null;
  try {
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS assessment_violations (id bigserial primary key, assessment_id bigint not null, student_id bigint not null, event_type varchar(50) not null, detail text, occurred_at timestamptz not null default now())`);
    await prisma.$executeRaw`
      INSERT INTO assessment_violations (assessment_id, student_id, event_type, detail, occurred_at)
      VALUES (${assessmentId}, ${user.id}, ${eventType}, ${detail}, NOW())
    `;
  } catch {
    // table may not exist yet; ignore silently
    return { ok: false as const, error: "Gagal mencatat pelanggaran." };
  }
  return { ok: true as const };
}

export async function savePretestAnswersAction(input: { phase: "pretest" | "posttest"; answers: Record<string, string> }) {
  const user = await requireRole(["murid"]);
  const phase = input.phase === "posttest" ? "posttest" : "pretest";
  const controls = await getSessionControlsAction().catch(() => []);
  const allowed = controls.find((c) => c.id === phase)?.isOpen ?? (phase === "pretest");
  if (!allowed) {
    return { ok: false as const, error: `${phase === "pretest" ? "Pretest" : "Posttest"} sedang ditutup oleh guru.` };
  }
  const assessmentId = await findAssessmentIdForPhase(phase);
  if (!assessmentId) {
    return { ok: false as const, error: `Belum ada assessment ${phase} yang dipublikasikan oleh guru. Minta guru menyiapkan/men-publish ${phase} dulu.` };
  }

  // sanitize
  const sanitized: Record<string, string> = {};
  for (const [k, v] of Object.entries(input.answers ?? {})) {
    const key = clean(k, 40);
    const val = clean(v, 5000);
    if (key && val) sanitized[key] = val;
  }
  const payload = sanitized as unknown as Prisma.InputJsonValue;

  const existing = await prisma.assessmentAttempt.findUnique({
    where: { assessmentId_studentId_attemptNo: { assessmentId, studentId: user.id, attemptNo: 1 } },
    select: { id: true },
  });

  if (existing) {
    await prisma.assessmentAttempt.update({ where: { id: existing.id }, data: { answers: payload, submittedAt: new Date() } });
  } else {
    await prisma.assessmentAttempt.create({ data: { assessmentId, studentId: user.id, attemptNo: 1, answers: payload, submittedAt: new Date() } });
  }

  revalidatePath("/guru/tes-ennis");
  return { ok: true as const, data: { assessmentId: assessmentId.toString() } };
}
