import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { getGroupAccess } from "@/lib/lkpd/group-work";

const schema = z.object({
  data: z.unknown(),
  baseVersion: z.number().int().positive().optional(),
});

export async function PUT(req: Request, ctx: { params: Promise<{ groupId: string; screen: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId, screen } = await ctx.params;
  const access = await getGroupAccess(user, groupId);
  if (!access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!access.isMember && !access.isTeacher) return NextResponse.json({ error: "Hanya anggota kelompok atau guru yang boleh mengedit draf." }, { status: 403 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validasi gagal", issues: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.groupWork.findUnique({ where: { groupId_screenKey: { groupId, screenKey: screen } } });
  if (existing && parsed.data.baseVersion && existing.draftVersion !== parsed.data.baseVersion) {
    return NextResponse.json({ error: "Konflik versi draf", currentVersion: existing.draftVersion }, { status: 409 });
  }

  const row = await prisma.groupWork.upsert({
    where: { groupId_screenKey: { groupId, screenKey: screen } },
    create: { groupId, screenKey: screen, draft: parsed.data.data as object, draftVersion: 1 },
    update: { draft: parsed.data.data as object, draftVersion: { increment: 1 } },
  });

  return NextResponse.json({ ok: true, draftVersion: row.draftVersion });
}
