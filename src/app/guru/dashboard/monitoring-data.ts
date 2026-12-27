import "server-only";

import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

export type SessionProgress = { key: string; label: string; percent: number; done: number; total: number };
export type MonitoringRow = {
  studentId: string;
  name: string;
  loginId: string;
  kelas: string;
  kelompok: string;
  sesi: string;
  lkpdId?: string | null;
  screen?: number | null;
  status: "belum_masuk" | "aktif" | "idle" | "tidak_ada_respon" | "keluar_halaman" | "keluar_fullscreen" | "praktikum";
  keluarHalaman: number;
  durasiOffPageDetik: number;
  lastSeenAt: string | null;
  updatedAt?: string | null;
};

function isDemo(loginId: string, name: string) {
  const s = `${loginId} ${name}`.toLowerCase();
  return s.includes("demo-murid") || s.includes("demo murid") || loginId.toLowerCase() === "demo";
}

async function ensureMonitoringTables() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS student_presence (
      student_id BIGINT PRIMARY KEY,
      class_id BIGINT NULL,
      lkpd_id VARCHAR(30) NULL,
      screen INT NULL,
      status VARCHAR(30) NOT NULL DEFAULT 'aktif',
      is_focused BOOLEAN NOT NULL DEFAULT TRUE,
      is_idle BOOLEAN NOT NULL DEFAULT FALSE,
      is_away BOOLEAN NOT NULL DEFAULT FALSE,
      is_fullscreen_exit BOOLEAN NOT NULL DEFAULT FALSE,
      is_practicum BOOLEAN NOT NULL DEFAULT FALSE,
      away_count INT NOT NULL DEFAULT 0,
      away_total_seconds INT NOT NULL DEFAULT 0,
      last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS lkpd_completions (
      student_id BIGINT NOT NULL,
      lkpd_id VARCHAR(30) NOT NULL,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (student_id, lkpd_id)
    )
  `);
}

export async function getMonitoringData() {
  const user = await requireRole(["guru"]);
  await ensureMonitoringTables();

  const students = await prisma.user.findMany({
    where: {
      role: "student",
      isActive: true,
      ...(user.schoolId ? { OR: [{ schoolId: user.schoolId }, { schoolId: null }] } : {}),
    },
    select: {
      id: true, loginId: true, fullName: true,
      classMemberships: { select: { groupName: true, class: { select: { name: true } } }, take: 1, orderBy: { joinedAt: "desc" } },
    },
    orderBy: { fullName: "asc" },
  });

  const filtered = students.filter((s) => !isDemo(s.loginId, s.fullName));
  const ids = filtered.map((s) => s.id);
  const total = filtered.length;

  const [presenceRows, completionRows, prePost] = await Promise.all([
    ids.length ? prisma.$queryRawUnsafe<any[]>(`SELECT student_id, lkpd_id, screen, status, is_focused, is_idle, is_away, is_fullscreen_exit, is_practicum, away_count, away_total_seconds, last_seen_at, updated_at FROM student_presence WHERE student_id = ANY($1::bigint[])`, ids) : Promise.resolve([]),
    ids.length ? prisma.$queryRawUnsafe<any[]>(`SELECT student_id, lkpd_id FROM lkpd_completions WHERE student_id = ANY($1::bigint[])`, ids) : Promise.resolve([]),
    ids.length ? prisma.assessmentAttempt.findMany({
      where: { studentId: { in: ids }, submittedAt: { not: null }, assessment: { phase: { in: ["pretest", "posttest"] } } },
      select: { studentId: true, assessment: { select: { phase: true } } },
    }).catch(() => []) : Promise.resolve([] as any[]),
  ]);

  const presenceByStudent = new Map<string, any>();
  for (const p of presenceRows) presenceByStudent.set(String(p.student_id), p);

  const completionSet = new Set<string>();
  for (const c of completionRows) completionSet.add(`${String(c.student_id)}:${String(c.lkpd_id)}`);

  const preDone = new Set<string>();
  const postDone = new Set<string>();
  for (const a of prePost as any[]) {
    const sid = String(a.studentId);
    const phase = a.assessment?.phase;
    if (phase === "pretest") preDone.add(sid);
    if (phase === "posttest") postDone.add(sid);
  }

  const now = Date.now();
  const rows: MonitoringRow[] = filtered.map((s) => {
    const sid = s.id.toString();
    const p = presenceByStudent.get(sid);
    const lastSeen = p?.last_seen_at ? new Date(p.last_seen_at) : null;
    const ageSec = lastSeen ? (now - lastSeen.getTime()) / 1000 : Infinity;

    let status: MonitoringRow["status"] = "belum_masuk";
    if (p) {
      if (p.is_practicum && ageSec <= 120) status = "praktikum";
      else if (p.is_away && ageSec <= 120) status = "keluar_halaman";
      else if (p.is_fullscreen_exit && ageSec <= 120) status = "keluar_fullscreen";
      else if ((p.is_idle || p.status === "idle") && ageSec <= 120) status = "idle";
      else if (ageSec > 120) status = "tidak_ada_respon";
      else status = "aktif";
    }

    const screenNum = p?.screen;
    const sesi = p?.lkpd_id ? `LKPD ${String(p.lkpd_id).replace("lkpd-", "")}${typeof screenNum === "number" ? ` / Layar ${screenNum}` : ""}` : "-";

    return {
      studentId: sid,
      name: s.fullName,
      loginId: s.loginId,
      kelas: s.classMemberships[0]?.class?.name ?? "-",
      kelompok: s.classMemberships[0]?.groupName ?? "-",
      sesi,
      lkpdId: p?.lkpd_id ? String(p.lkpd_id) : null,
      screen: typeof screenNum === "number" ? screenNum : null,
      status,
      keluarHalaman: Number(p?.away_count ?? 0),
      durasiOffPageDetik: Number(p?.away_total_seconds ?? 0),
      lastSeenAt: lastSeen ? lastSeen.toISOString() : null,
      updatedAt: p?.updated_at ? new Date(p.updated_at).toISOString() : (lastSeen ? lastSeen.toISOString() : null),
    };
  });

  const countDone = (pred: (sid: string) => boolean) => filtered.filter((s) => pred(s.id.toString())).length;
  const pct = (done: number) => (total === 0 ? 0 : Math.round((done / total) * 100));

  const sessions: SessionProgress[] = [
    { key: "lkpd-1", label: "L1", done: countDone((sid) => completionSet.has(`${sid}:lkpd-1`)), total, percent: 0 },
    { key: "lkpd-2", label: "L2", done: countDone((sid) => completionSet.has(`${sid}:lkpd-2`)), total, percent: 0 },
    { key: "lkpd-3", label: "L3", done: countDone((sid) => completionSet.has(`${sid}:lkpd-3`)), total, percent: 0 },
    { key: "lkpd-4", label: "L4", done: countDone((sid) => completionSet.has(`${sid}:lkpd-4`)), total, percent: 0 },
    { key: "pretest", label: "PRE", done: countDone((sid) => preDone.has(sid)), total, percent: 0 },
    { key: "posttest", label: "POST", done: countDone((sid) => postDone.has(sid)), total, percent: 0 },
  ].map((s) => ({ ...s, percent: pct(s.done) }));

  const lkpdDoneAll4 = countDone((sid) => [1,2,3,4].every((n) => completionSet.has(`${sid}:lkpd-${n}`)));
  const ketuntasan = { percent: pct(lkpdDoneAll4), done: lkpdDoneAll4, total };

  return { sessions, ketuntasan, rows, totalStudents: total, generatedAt: new Date().toISOString() };
}
