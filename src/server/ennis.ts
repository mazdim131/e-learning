import "server-only";

import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";
import { DEFAULT_ENNIS_INDICATORS, clampScore, type EnnisIndicatorDef } from "@/lib/ennis";

export type SpeedGraderStudent = {
  id: string;
  name: string;
  loginId: string;
};

export type SpeedGraderPayload = {
  indicators: EnnisIndicatorDef[];
  students: SpeedGraderStudent[];
  pretestAssessmentId: string | null;
  posttestAssessmentId: string | null;
  moduleTitle: string | null;
  // scores[studentId][indicatorId] = { pretest, posttest }
  scores: Record<string, Record<string, { pretest: number | null; posttest: number | null }>>;
  // answers[studentId] = { pretest: {...}, posttest: {...} }
  answers: Record<string, { pretest: Record<string, string>; posttest: Record<string, string> }>;
};

export async function assertTeacherOwnsAssessment(assessmentId: bigint, teacherUserId: bigint) {
  const a = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    select: { id: true, module: { select: { ownerId: true } } },
  });
  if (!a || a.module.ownerId !== teacherUserId) {
    throw new Error("FORBIDDEN");
  }
  return a;
}

export async function getIndicators(): Promise<EnnisIndicatorDef[]> {
  try {
    const rows = await prisma.ennisIndicator.findMany({ orderBy: [{ groupNo: "asc" }, { code: "asc" }] });
    // Gunakan data DB hanya jika sudah 15 butir (format per-soal). Jika masih 5 indikator lama, pakai default 15 butir.
    if (rows.length >= 15) {
      return rows.map((r) => ({
        id: r.id.toString(),
        code: String(r.code),
        name: r.name,
        taxonomy: r.description ?? undefined,
        maxScore: 4,
      }));
    }
  } catch {
    // table may not exist yet; fallback to defaults
  }
  return DEFAULT_ENNIS_INDICATORS;
}

export async function loadSpeedGraderData(moduleId?: string): Promise<SpeedGraderPayload> {
  const teacher = await requireRole(["guru"]);

  // pick module: selected or latest owned module
  let moduleRow: { id: bigint; title: string } | null = null;
  if (moduleId) {
    try {
      moduleRow = await prisma.module.findFirst({ where: { id: BigInt(moduleId), ownerId: teacher.id }, select: { id: true, title: true } });
    } catch {
      moduleRow = null;
    }
  }
  if (!moduleRow) {
    moduleRow = await prisma.module.findFirst({ where: { ownerId: teacher.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true } });
  }

  const indicators = await getIndicators();

  const studentsRows = await prisma.user.findMany({
    where: { role: "student", isActive: true, ...(teacher.schoolId ? { schoolId: teacher.schoolId } : {}) },
    select: { id: true, fullName: true, loginId: true },
    orderBy: { fullName: "asc" },
  });
  const students: SpeedGraderStudent[] = studentsRows.map((s) => ({
    id: s.id.toString(),
    name: s.fullName,
    loginId: s.loginId,
  }));

  let pretestAssessmentId: string | null = null;
  let posttestAssessmentId: string | null = null;
  const scores: SpeedGraderPayload["scores"] = {};
  const answers: SpeedGraderPayload["answers"] = {};
  for (const s of students) {
    scores[s.id] = {};
    answers[s.id] = { pretest: {}, posttest: {} };
  }

  if (!moduleRow) {
    return { indicators, students, pretestAssessmentId, posttestAssessmentId, moduleTitle: null, scores, answers };
  }

  // find or create pretest/posttest assessments for module
  const existing = await prisma.assessment.findMany({
    where: { moduleId: moduleRow.id, phase: { in: ["pretest", "posttest"] } },
    select: { id: true, phase: true },
  });
  let pre = existing.find((a) => a.phase === "pretest") ?? null;
  let post = existing.find((a) => a.phase === "posttest") ?? null;

  if (!pre) {
    pre = await prisma.assessment.create({
      data: { moduleId: moduleRow.id, openedBy: teacher.id, type: "ennis", phase: "pretest", status: "published" },
      select: { id: true, phase: true },
    });
  }
  if (!post) {
    post = await prisma.assessment.create({
      data: { moduleId: moduleRow.id, openedBy: teacher.id, type: "ennis", phase: "posttest", status: "published" },
      select: { id: true, phase: true },
    });
  }
  pretestAssessmentId = pre.id.toString();
  posttestAssessmentId = post.id.toString();

  const attempts = await prisma.assessmentAttempt.findMany({
    where: { assessmentId: { in: [pre.id, post.id] } },
    select: { assessmentId: true, studentId: true, scoreByIndicator: true, answers: true },
  });

  for (const at of attempts) {
    const sid = at.studentId.toString();
    if (!scores[sid]) scores[sid] = {};
    if (!answers[sid]) answers[sid] = { pretest: {}, posttest: {} };
    const map = (at.scoreByIndicator && typeof at.scoreByIndicator === "object" && !Array.isArray(at.scoreByIndicator))
      ? (at.scoreByIndicator as Record<string, unknown>)
      : {};
    const phase = at.assessmentId === pre.id ? "pretest" : "posttest";
    for (const ind of indicators) {
      const raw = map[ind.id];
      const val = typeof raw === "number" ? clampScore(raw, ind.maxScore) : null;
      const prev = scores[sid][ind.id] ?? { pretest: null, posttest: null };
      scores[sid][ind.id] = { ...prev, [phase]: val } as { pretest: number | null; posttest: number | null };
    }

    const ansRaw = (at.answers && typeof at.answers === "object" && !Array.isArray(at.answers))
      ? (at.answers as Record<string, unknown>) : {};
    const cleanAns: Record<string, string> = {};
    for (const [k, v] of Object.entries(ansRaw)) {
      if (typeof v === "string") cleanAns[k] = v;
    }
    answers[sid][phase] = cleanAns;
  }

  // ensure all indicator keys exist
  for (const s of students) {
    for (const ind of indicators) {
      if (!scores[s.id][ind.id]) scores[s.id][ind.id] = { pretest: null, posttest: null };
    }
  }

  return { indicators, students, pretestAssessmentId, posttestAssessmentId, moduleTitle: moduleRow.title, scores, answers };
}
