import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { getGroupAccess } from "@/lib/lkpd/group-work";

export async function GET(_req: Request, ctx: { params: Promise<{ groupId: string; screen: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId, screen } = await ctx.params;
  const access = await getGroupAccess(user, groupId);
  if (!access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let work = null;
  try {
    work = await prisma.groupWork.findUnique({ where: { groupId_screenKey: { groupId, screenKey: screen } } });
  } catch {
    // stale prisma client after schema change
  }

  const base = {
    groupId,
    screenKey: screen,
    access: {
      isTeacher: access.isTeacher,
      isMember: access.isMember,
      isFiller: access.isFiller,
      fillerUserId: access.fillerUserId,
      fillerName: access.fillerName,
      groupName: access.groupName,
      members: access.members,
    },
    draft: null as unknown,
    draftVersion: 1,
    published: null as unknown,
    publishedVersion: 0,
    publishedAt: null as string | null,
    publishedBy: null as string | null,
  };

  if (!work) return NextResponse.json(base);

  // Anggota kelompok/guru boleh membaca draft
  const canSeeDraft = access.isTeacher || access.isMember || access.isFiller;
  return NextResponse.json({
    ...base,
    draft: canSeeDraft ? work.draft : null,
    draftVersion: work.draftVersion,
    published: work.published,
    publishedVersion: work.publishedVersion,
    publishedAt: work.publishedAt?.toISOString() ?? null,
    publishedBy: work.publishedBy,
  });
}
