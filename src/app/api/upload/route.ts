import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { requireRole } from "@/lib/auth/server";
import { prisma } from "@/lib/db";

const ALLOWED = new Map<string, string>([
  ["application/pdf", "pdf"],
  ["application/vnd.ms-powerpoint", "ppt"],
  ["application/vnd.openxmlformats-officedocument.presentationml.presentation", "pptx"],
]);

const MAX_BYTES = 10 * 1024 * 1024; // 10MB

export async function POST(request: Request) {
  const user = await requireRole(["guru"]);

  const form = await request.formData();
  const moduleIdRaw = String(form.get("moduleId") ?? "");
  const title = String(form.get("title") ?? "").trim().slice(0, 200);
  const file = form.get("file");

  if (!moduleIdRaw || !title) {
    return NextResponse.json({ error: "Module dan judul wajib diisi." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File wajib dipilih." }, { status: 400 });
  }
  if (!ALLOWED.has(file.type)) {
    return NextResponse.json({ error: "Tipe file harus PDF, PPT, atau PPTX." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Ukuran file maksimal 10MB." }, { status: 400 });
  }

  let moduleId: bigint;
  try { moduleId = BigInt(moduleIdRaw); } catch {
    return NextResponse.json({ error: "ID modul tidak valid." }, { status: 400 });
  }

  const mod = await prisma.module.findUnique({ where: { id: moduleId }, select: { id: true, ownerId: true } });
  if (!mod || mod.ownerId !== user.id) {
    return NextResponse.json({ error: "Modul tidak ditemukan." }, { status: 404 });
  }

  const ext = ALLOWED.get(file.type) ?? "bin";
  const safeBase = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || `file.${ext}`;
  const name = `${Date.now()}-${randomBytes(4).toString("hex")}-${safeBase}`;
  const dir = path.join(process.cwd(), "public", "uploads", "materials");
  await mkdir(dir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, name), bytes);

  const storagePath = `/uploads/materials/${name}`;

  const resource = await prisma.resource.create({
    data: {
      moduleId,
      uploadedBy: user.id,
      kind: ext === "pdf" ? "pdf" : "ppt",
      title,
      fileName: file.name,
      storagePath,
      mimeType: file.type,
      fileSize: BigInt(file.size),
    },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, id: resource.id.toString(), storagePath });
}
