"use server";

import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

async function ensureTables() {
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

export type PresenceStatusInput = {
  lkpdId?: string;
  screen?: number;
  status: "aktif" | "idle" | "keluar_halaman" | "keluar_fullscreen" | "praktikum" | "tidak_ada_respon";
  isFocused: boolean;
  isIdle?: boolean;
  isAway?: boolean;
  isFullscreenExit?: boolean;
  isPracticum?: boolean;
  awayCountDelta?: number;
  awaySecondsDelta?: number;
};

export async function upsertPresenceAction(input: PresenceStatusInput) {
  const user = await requireRole(["murid"]);
  await ensureTables();

  const membership = await prisma.classMember.findFirst({
    where: { studentId: user.id },
    select: { classId: true },
    orderBy: { joinedAt: "desc" },
  });
  const classId = membership?.classId ?? null;

  const awayCountDelta = Math.max(0, Math.floor(input.awayCountDelta ?? 0));
  const awaySecondsDelta = Math.max(0, Math.floor(input.awaySecondsDelta ?? 0));

  await prisma.$executeRawUnsafe(
    `INSERT INTO student_presence (
      student_id, class_id, lkpd_id, screen, status, is_focused, is_idle, is_away, is_fullscreen_exit, is_practicum,
      away_count, away_total_seconds, last_seen_at, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,NOW(),NOW())
    ON CONFLICT (student_id) DO UPDATE SET
      class_id = EXCLUDED.class_id,
      lkpd_id = EXCLUDED.lkpd_id,
      screen = EXCLUDED.screen,
      status = EXCLUDED.status,
      is_focused = EXCLUDED.is_focused,
      is_idle = EXCLUDED.is_idle,
      is_away = EXCLUDED.is_away,
      is_fullscreen_exit = EXCLUDED.is_fullscreen_exit,
      is_practicum = EXCLUDED.is_practicum,
      away_count = student_presence.away_count + $11,
      away_total_seconds = student_presence.away_total_seconds + $12,
      last_seen_at = NOW(),
      updated_at = NOW()`,
    user.id,
    classId,
    input.lkpdId ?? null,
    typeof input.screen === "number" ? input.screen : null,
    input.status,
    !!input.isFocused,
    !!input.isIdle,
    !!input.isAway,
    !!input.isFullscreenExit,
    !!input.isPracticum,
    awayCountDelta,
    awaySecondsDelta
  );

  return { ok: true as const };
}

export async function markLkpdCompletedAction(lkpdId: string) {
  const user = await requireRole(["murid"]);
  await ensureTables();
  const id = String(lkpdId || "").slice(0, 30);
  if (!/^lkpd-[1-4]$/.test(id)) return { ok: false as const, error: "LKPD tidak valid" };
  await prisma.$executeRawUnsafe(
    `INSERT INTO lkpd_completions (student_id, lkpd_id, completed_at)
     VALUES ($1,$2,NOW())
     ON CONFLICT (student_id, lkpd_id) DO NOTHING`,
    user.id,
    id
  );
  return { ok: true as const };
}
