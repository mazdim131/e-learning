"use server";

import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function logAssessmentViolationAction(input: {
  assessmentId: string;
  eventType: string;
  detail?: string;
}) {
  const user = await requireRole(["murid"]);

  let assessmentId: bigint;
  try {
    assessmentId = BigInt(input.assessmentId);
  } catch {
    return { ok: false as const, error: "Assessment tidak valid." };
  }

  const eventType = clean(input.eventType, 50);
  const allowed = new Set(["tab_hidden", "window_blur", "fullscreen_exit", "page_leave", "copy", "paste", "cut"]);
  if (!allowed.has(eventType)) {
    return { ok: false as const, error: "Jenis pelanggaran tidak valid." };
  }

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, status: true, module: { select: { schoolId: true } } },
  });
  if (!assessment || assessment.status !== "published") {
    return { ok: false as const, error: "Assessment tidak aktif." };
  }
  if (user.schoolId && assessment.module.schoolId && user.schoolId !== assessment.module.schoolId) {
    return { ok: false as const, error: "Akses ditolak." };
  }

  const detail = clean(input.detail, 500) || null;

  try {
    await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS assessment_violations (id bigserial primary key, assessment_id bigint not null, student_id bigint not null, event_type varchar(50) not null, detail text, occurred_at timestamptz not null default now())`);
    await prisma.$executeRaw`
      INSERT INTO assessment_violations (assessment_id, student_id, event_type, detail, occurred_at)
      VALUES (${assessmentId}, ${user.id}, ${eventType}, ${detail}, NOW())
    `;
  } catch {
    return {
      ok: false as const,
      error: "Tabel assessment_violations belum tersedia. Jalankan SQL setup yang diberikan.",
    };
  }

  return { ok: true as const };
}
