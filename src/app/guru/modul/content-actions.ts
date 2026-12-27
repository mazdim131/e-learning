"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/server";
import {
  activateContentVersion,
  ensureContentDefaults,
  getActiveContent,
  getDefaultPayload,
  listContentVersions,
  saveNewContentVersion,
  type ContentKind,
} from "@/lib/content/store";

export async function getEditorContentAction(kind: ContentKind, key: string) {
  await requireRole(["guru"]);
  await ensureContentDefaults(kind);
  const active = await getActiveContent(kind, key);
  const versions = await listContentVersions(kind, key);
  return {
    activeVersion: active?.version ?? 0,
    payload: active?.payload ?? getDefaultPayload(kind, key),
    versions,
  };
}

export async function saveEditorContentAction(input: { kind: ContentKind; key: string; payload: unknown }) {
  const user = await requireRole(["guru"]);
  const kind = input.kind;
  const key = input.key;
  if (kind !== "lkpd" && kind !== "kartu_info") return { ok: false as const, error: "Jenis konten tidak valid." };
  if (!/^lkpd-[1-4]$/.test(key)) return { ok: false as const, error: "Key konten tidak valid." };

  // basic shape guard
  if (!input.payload || typeof input.payload !== "object") return { ok: false as const, error: "Payload tidak valid." };

  const saved = await saveNewContentVersion(kind, key, input.payload, user.id);
  revalidatePath("/guru/modul");
  revalidatePath("/guru/kartu-info");
  revalidatePath("/murid", "layout");
  revalidatePath("/murid/lkpd");
  revalidatePath(`/murid/lkpd/${key}`);
  revalidatePath(`/murid/kartu-info/${key}`);
  return { ok: true as const, version: saved.version };
}

export async function restoreDefaultContentAction(input: { kind: ContentKind; key: string }) {
  await requireRole(["guru"]);
  if (input.kind !== "lkpd" && input.kind !== "kartu_info") return { ok: false as const, error: "Jenis konten tidak valid." };
  if (!/^lkpd-[1-4]$/.test(input.key)) return { ok: false as const, error: "Key konten tidak valid." };
  await ensureContentDefaults(input.kind);
  await activateContentVersion(input.kind, input.key, 0);
  revalidatePath("/guru/modul");
  revalidatePath("/guru/kartu-info");
  revalidatePath("/murid", "layout");
  revalidatePath("/murid/lkpd");
  revalidatePath(`/murid/lkpd/${input.key}`);
  revalidatePath(`/murid/kartu-info/${input.key}`);
  return { ok: true as const, version: 0 };
}
