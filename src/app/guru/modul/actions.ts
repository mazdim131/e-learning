"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth/server";

function clean(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isYoutubeUrl(url: string) {
  return /^(https?:\/\/)?(www\.)?(youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)/i.test(url);
}

export async function createModuleAction(input: { title: string; description?: string }) {
  const user = await requireRole(["guru"]);
  const title = clean(input.title, 200);
  const description = clean(input.description ?? "", 2000);

  if (!title) return { ok: false as const, error: "Judul modul wajib diisi." };

  const mod = await prisma.module.create({
    data: {
      title,
      description: description || null,
      ownerId: user.id,
      schoolId: user.schoolId,
      status: "draft",
      visibility: "private",
    },
    select: { id: true },
  });

  revalidatePath("/guru/modul");
  revalidatePath("/guru/dashboard");
  return { ok: true as const, data: { id: mod.id.toString() } };
}

export async function updateModuleStatusAction(input: { id: string; status: string }) {
  const user = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  const status = clean(input.status, 30);
  if (!id || !["draft", "published"].includes(status)) return { ok: false as const, error: "Status tidak valid." };

  let moduleId: bigint;
  try { moduleId = BigInt(id); } catch { return { ok: false as const, error: "ID modul tidak valid." }; }

  const mod = await prisma.module.findUnique({ where: { id: moduleId }, select: { id: true, ownerId: true } });
  if (!mod || mod.ownerId !== user.id) return { ok: false as const, error: "Modul tidak ditemukan." };

  await prisma.module.update({ where: { id: moduleId }, data: { status } });
  revalidatePath("/guru/modul");
  revalidatePath("/guru/dashboard");
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}

export async function deleteModuleAction(input: { id: string }) {
  const user = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  if (!id) return { ok: false as const, error: "ID modul tidak valid." };

  let moduleId: bigint;
  try { moduleId = BigInt(id); } catch { return { ok: false as const, error: "ID modul tidak valid." }; }

  const mod = await prisma.module.findUnique({ where: { id: moduleId }, select: { id: true, ownerId: true } });
  if (!mod || mod.ownerId !== user.id) return { ok: false as const, error: "Modul tidak ditemukan." };

  // Hapus turunan agar aman dari FK constraint.
  const assessments = await prisma.assessment.findMany({ where: { moduleId }, select: { id: true } });
  const assessmentIds = assessments.map((a) => a.id);

  await prisma.$transaction([
    ...(assessmentIds.length > 0
      ? [
          prisma.assessmentAttempt.deleteMany({ where: { assessmentId: { in: assessmentIds } } }),
          prisma.assessmentItem.deleteMany({ where: { assessmentId: { in: assessmentIds } } }),
          prisma.assessment.deleteMany({ where: { id: { in: assessmentIds } } }),
        ]
      : []),
    prisma.resource.deleteMany({ where: { moduleId } }),
    prisma.module.delete({ where: { id: moduleId } }),
  ]);

  revalidatePath("/guru/modul");
  revalidatePath("/guru/dashboard");
  return { ok: true as const };
}

export async function addYoutubeResourceAction(input: { moduleId: string; title: string; url: string }) {
  const user = await requireRole(["guru"]);
  const moduleIdStr = clean(input.moduleId, 30);
  const title = clean(input.title, 200);
  const url = clean(input.url, 500);

  if (!moduleIdStr || !title || !url) return { ok: false as const, error: "Judul dan link YouTube wajib diisi." };
  if (!isYoutubeUrl(url)) return { ok: false as const, error: "Link harus berupa URL YouTube yang valid." };

  let moduleId: bigint;
  try { moduleId = BigInt(moduleIdStr); } catch { return { ok: false as const, error: "ID modul tidak valid." }; }

  const mod = await prisma.module.findUnique({ where: { id: moduleId }, select: { id: true, ownerId: true } });
  if (!mod || mod.ownerId !== user.id) return { ok: false as const, error: "Modul tidak ditemukan." };

  await prisma.resource.create({
    data: {
      moduleId,
      uploadedBy: user.id,
      kind: "youtube",
      title,
      storagePath: url,
      mimeType: "video/youtube",
      metadata: { url },
    },
  });

  revalidatePath("/guru/modul");
  return { ok: true as const };
}

export async function addTextResourceAction(input: { moduleId: string; title: string; content: string }) {
  const user = await requireRole(["guru"]);
  const moduleIdStr = clean(input.moduleId, 30);
  const title = clean(input.title, 200);
  const content = clean(input.content, 10000);

  if (!moduleIdStr || !title || !content) return { ok: false as const, error: "Judul dan isi teks wajib diisi." };

  let moduleId: bigint;
  try { moduleId = BigInt(moduleIdStr); } catch { return { ok: false as const, error: "ID modul tidak valid." }; }

  const mod = await prisma.module.findUnique({ where: { id: moduleId }, select: { id: true, ownerId: true } });
  if (!mod || mod.ownerId !== user.id) return { ok: false as const, error: "Modul tidak ditemukan." };

  await prisma.resource.create({
    data: {
      moduleId,
      uploadedBy: user.id,
      kind: "text",
      title,
      storagePath: null,
      mimeType: "text/plain",
      metadata: { content },
    },
  });

  revalidatePath("/guru/modul");
  revalidatePath("/murid/dashboard");
  return { ok: true as const };
}

export async function deleteResourceAction(input: { id: string }) {
  const user = await requireRole(["guru"]);
  const id = clean(input.id, 30);
  if (!id) return { ok: false as const, error: "ID resource tidak valid." };
  let resourceId: bigint;
  try { resourceId = BigInt(id); } catch { return { ok: false as const, error: "ID resource tidak valid." }; }

  const res = await prisma.resource.findUnique({
    where: { id: resourceId },
    select: { id: true, module: { select: { ownerId: true } } },
  });
  if (!res || res.module.ownerId !== user.id) return { ok: false as const, error: "Materi tidak ditemukan." };

  await prisma.resource.delete({ where: { id: resourceId } });
  revalidatePath("/guru/modul");
  return { ok: true as const };
}
