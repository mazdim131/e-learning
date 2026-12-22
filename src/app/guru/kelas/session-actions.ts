"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

export type SessionControl = { id: string; isOpen: boolean };

const DEFAULTS: SessionControl[] = [
  { id: "lkpd-1", isOpen: true },
  { id: "lkpd-2", isOpen: true },
  { id: "lkpd-3", isOpen: true },
  { id: "lkpd-4", isOpen: false },
  { id: "pretest", isOpen: true },
  { id: "posttest", isOpen: false },
];

async function ensureTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

export async function getSessionControlsAction(): Promise<SessionControl[]> {
  try {
    await ensureTable();
    const rows = await prisma.$queryRawUnsafe<{ key: string; value: unknown }[]>(
      `SELECT key, value FROM app_settings WHERE key = 'session_controls' LIMIT 1`
    );
    if (rows.length > 0 && Array.isArray(rows[0].value)) {
      const saved = rows[0].value as SessionControl[];
      const map = new Map(saved.map((s) => [s.id, !!s.isOpen]));
      return DEFAULTS.map((d) => ({ id: d.id, isOpen: map.has(d.id) ? !!map.get(d.id) : d.isOpen }));
    }
  } catch {
    // fallback defaults
  }
  return DEFAULTS;
}

export async function setSessionControlAction(input: { id: string; isOpen: boolean }) {
  await requireRole(["guru"]);
  await ensureTable();
  const current = await getSessionControlsAction();
  const next = current.map((s) => (s.id === input.id ? { ...s, isOpen: input.isOpen } : s));
  const json = JSON.stringify(next);
  await prisma.$executeRawUnsafe(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ('session_controls', $1::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
    json
  );
  revalidatePath("/guru/kelas");
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}
