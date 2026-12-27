import "server-only";

import { prisma } from "@/lib/db";
import { LKPD_1, LKPD_2, LKPD_3, LKPD_4, LKPD_SCREENS, type LkpdId } from "@/lib/content/lkpd";
import { KARTU_INFO } from "@/lib/content/kartu-info";

export type ContentKind = "lkpd" | "kartu_info";

type VersionRow = {
  id: number;
  kind: string;
  content_key: string;
  version: number;
  payload: unknown;
  is_active: boolean;
  created_at: Date;
};

const LKPD_DEFAULTS: Record<string, unknown> = {
  "lkpd-1": LKPD_1,
  "lkpd-2": LKPD_2,
  "lkpd-3": LKPD_3,
  "lkpd-4": LKPD_4,
};

const KARTU_INFO_DEFAULTS: Record<string, unknown> = {
  "lkpd-1": KARTU_INFO["lkpd-1"],
  "lkpd-2": KARTU_INFO["lkpd-2"],
  "lkpd-3": KARTU_INFO["lkpd-3"],
  "lkpd-4": KARTU_INFO["lkpd-4"],
};

export function getDefaultPayload(kind: ContentKind, key: string): unknown | null {
  if (kind === "lkpd") return LKPD_DEFAULTS[key] ?? null;
  if (kind === "kartu_info") return KARTU_INFO_DEFAULTS[key] ?? null;
  return null;
}

export function listContentKeys(kind: ContentKind): string[] {
  if (kind === "lkpd") return ["lkpd-1", "lkpd-2", "lkpd-3", "lkpd-4"];
  if (kind === "kartu_info") return ["lkpd-1", "lkpd-2", "lkpd-3", "lkpd-4"];
  return [];
}

async function ensureTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS content_versions (
      id BIGSERIAL PRIMARY KEY,
      kind TEXT NOT NULL,
      content_key TEXT NOT NULL,
      version INTEGER NOT NULL,
      payload JSONB NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT FALSE,
      note TEXT NULL,
      created_by BIGINT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS content_versions_kind_key_version_uq
    ON content_versions (kind, content_key, version)
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS content_versions_active_idx
    ON content_versions (kind, content_key, is_active)
  `);
}

async function ensureDefaultVersion(kind: ContentKind, key: string) {
  const def = getDefaultPayload(kind, key);
  if (!def) return;
  const existing = await prisma.$queryRawUnsafe<VersionRow[]>(
    `SELECT id, kind, content_key, version, payload, is_active, created_at
     FROM content_versions WHERE kind = $1 AND content_key = $2 AND version = 0 LIMIT 1`,
    kind,
    key
  );
  if (existing.length === 0) {
    const json = JSON.stringify(def);
    await prisma.$executeRawUnsafe(
      `INSERT INTO content_versions (kind, content_key, version, payload, is_active, note)
       VALUES ($1, $2, 0, $3::jsonb, TRUE, 'Isi bawaan')
       ON CONFLICT (kind, content_key, version) DO NOTHING`,
      kind,
      key,
      json
    );
  } else {
    // ensure there is an active version; if none, activate v0
    const active = await prisma.$queryRawUnsafe<VersionRow[]>(
      `SELECT id FROM content_versions WHERE kind = $1 AND content_key = $2 AND is_active = TRUE LIMIT 1`,
      kind,
      key
    );
    if (active.length === 0) {
      await prisma.$executeRawUnsafe(
        `UPDATE content_versions SET is_active = TRUE WHERE kind = $1 AND content_key = $2 AND version = 0`,
        kind,
        key
      );
    }
  }
}

export async function ensureContentDefaults(kind: ContentKind) {
  await ensureTable();
  for (const key of listContentKeys(kind)) {
    await ensureDefaultVersion(kind, key);
  }
}

export async function getActiveContent<T = unknown>(kind: ContentKind, key: string): Promise<{ version: number; payload: T } | null> {
  try {
    await ensureTable();
    await ensureDefaultVersion(kind, key);
    const rows = await prisma.$queryRawUnsafe<VersionRow[]>(
      `SELECT id, kind, content_key, version, payload, is_active, created_at
       FROM content_versions WHERE kind = $1 AND content_key = $2 AND is_active = TRUE
       ORDER BY version DESC LIMIT 1`,
      kind,
      key
    );
    if (rows.length > 0) return { version: rows[0].version, payload: rows[0].payload as T };
  } catch {
    // fallback below
  }
  const def = getDefaultPayload(kind, key);
  if (!def) return null;
  return { version: 0, payload: def as T };
}

export async function listContentVersions(kind: ContentKind, key: string): Promise<{ version: number; isActive: boolean; createdAt: string; note: string | null }[]> {
  await ensureTable();
  await ensureDefaultVersion(kind, key);
  const rows = await prisma.$queryRawUnsafe<(VersionRow & { note: string | null })[]>(
    `SELECT id, kind, content_key, version, payload, is_active, created_at, note
     FROM content_versions WHERE kind = $1 AND content_key = $2 ORDER BY version DESC`,
    kind,
    key
  );
  return rows.map((r) => ({ version: r.version, isActive: r.is_active, createdAt: r.created_at.toISOString(), note: r.note ?? null }));
}

export async function saveNewContentVersion(kind: ContentKind, key: string, payload: unknown, createdBy?: bigint | null): Promise<{ version: number }> {
  await ensureTable();
  await ensureDefaultVersion(kind, key);
  const rows = await prisma.$queryRawUnsafe<{ max: number | null }[]>(
    `SELECT MAX(version) as max FROM content_versions WHERE kind = $1 AND content_key = $2`,
    kind,
    key
  );
  const nextVersion = (rows[0]?.max ?? 0) + 1;
  const json = JSON.stringify(payload);
  await prisma.$executeRawUnsafe(`UPDATE content_versions SET is_active = FALSE WHERE kind = $1 AND content_key = $2`, kind, key);
  await prisma.$executeRawUnsafe(
    `INSERT INTO content_versions (kind, content_key, version, payload, is_active, note, created_by)
     VALUES ($1, $2, $3, $4::jsonb, TRUE, $5, $6)`,
    kind,
    key,
    nextVersion,
    json,
    `Versi ${nextVersion}`,
    createdBy ?? null
  );
  return { version: nextVersion };
}

export async function activateContentVersion(kind: ContentKind, key: string, version: number): Promise<void> {
  await ensureTable();
  await ensureDefaultVersion(kind, key);
  await prisma.$executeRawUnsafe(`UPDATE content_versions SET is_active = FALSE WHERE kind = $1 AND content_key = $2`, kind, key);
  await prisma.$executeRawUnsafe(
    `UPDATE content_versions SET is_active = TRUE WHERE kind = $1 AND content_key = $2 AND version = $3`,
    kind,
    key,
    version
  );
}

// Helper for LKPD payload normalization (keeps shape stable)
export type LkpdPayload = {
  meta: any;
  screens: any[];
  [k: string]: any;
};

export function getDefaultLkpdPayload(id: string): LkpdPayload | null {
  const def = getDefaultPayload("lkpd", id);
  return (def as LkpdPayload) ?? null;
}

export function getDefaultKartuInfoPayload(id: string) {
  const def = getDefaultPayload("kartu_info", id);
  return def ?? null;
}

export const LKPD_SCREEN_LABELS_DEFAULT = LKPD_SCREENS;
export type { LkpdId };
