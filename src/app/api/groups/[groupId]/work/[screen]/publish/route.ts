import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { getGroupAccess } from "@/lib/lkpd/group-work";

export async function POST(_req: Request, ctx: { params: Promise<{ groupId: string; screen: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId, screen } = await ctx.params;
  const access = await getGroupAccess(user, groupId);
  if (!access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!access.isMember && !access.isTeacher) return NextResponse.json({ error: "Hanya anggota kelompok atau guru yang boleh mengirim." }, { status: 403 });

  const existing = await prisma.groupWork.findUnique({ where: { groupId_screenKey: { groupId, screenKey: screen } } });
  if (!existing?.draft) return NextResponse.json({ error: "Belum ada draf untuk dikirim." }, { status: 400 });

  const nextVersion = (existing.publishedVersion ?? 0) + 1;
  const now = new Date();
  const publishedBy = user.fullName;

  const [updated] = await prisma.$transaction([
    prisma.groupWork.update({
      where: { groupId_screenKey: { groupId, screenKey: screen } },
      data: { published: existing.draft as object, publishedVersion: nextVersion, publishedAt: now, publishedBy },
    }),
    prisma.groupWorkHistory.create({
      data: { groupId, screenKey: screen, version: nextVersion, snapshot: existing.draft as object, publishedBy, publishedAt: now },
    }),
  ]);

  return NextResponse.json({ ok: true, publishedVersion: updated.publishedVersion, publishedAt: updated.publishedAt?.toISOString() ?? null, publishedBy: updated.publishedBy });
}
