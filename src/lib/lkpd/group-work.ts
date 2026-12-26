import { prisma } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/server";
import { parseGroupId, slugGroupName } from "@/lib/lkpd/group-products";

export type GroupAccess = {
  groupId: string;
  classId: bigint;
  groupName: string;
  isTeacher: boolean;
  isMember: boolean;
  isFiller: boolean;
  fillerUserId: string | null;
  fillerName: string | null;
  members: { id: string; name: string }[];
};

export async function getGroupAccess(user: CurrentUser, groupId: string): Promise<GroupAccess | null> {
  const parsed = parseGroupId(groupId);
  if (!parsed) return null;
  const { classId, groupSlug } = parsed;

  const cls = await prisma.class.findUnique({ where: { id: classId }, select: { id: true, teacherId: true } });
  if (!cls) return null;

  const members = await prisma.classMember.findMany({
    where: { classId },
    select: { studentId: true, groupName: true, student: { select: { fullName: true } } },
    orderBy: { joinedAt: "asc" },
  });
  const groupMembers = members.filter((m) => slugGroupName(m.groupName ?? "") === groupSlug);
  if (groupMembers.length === 0) {
    // allow teacher of class even if no members found
    if (user.role === "guru" && cls.teacherId === user.id) {
      return { groupId, classId, groupName: groupSlug, isTeacher: true, isMember: false, isFiller: true, fillerUserId: null, fillerName: null, members: [] };
    }
    return null;
  }
  const groupName = groupMembers[0].groupName ?? groupSlug;
  const memberIds = groupMembers.map((m) => m.studentId);
  const isTeacher = user.role === "guru" && cls.teacherId === user.id;
  const isMember = user.role === "murid" && memberIds.some((id) => id === user.id);
  if (!isTeacher && !isMember) return null;

  let fillerUserId: bigint | null = null;
  try {
    const settings = await prisma.groupSettings.findUnique({ where: { groupId }, select: { fillerUserId: true } });
    fillerUserId = settings?.fillerUserId ?? null;
  } catch {
    // Prisma client may be stale after schema change; fallback to first member.
    fillerUserId = null;
  }
  if (!fillerUserId) {
    // default sementara: anggota pertama
    fillerUserId = memberIds[0] ?? null;
  }
  const fillerMember = groupMembers.find((m) => m.studentId === fillerUserId);
  const fillerName = fillerMember?.student.fullName ?? null;
  const isFiller = isTeacher || (user.role === "murid" && fillerUserId === user.id);

  return {
    groupId,
    classId,
    groupName,
    isTeacher,
    isMember,
    isFiller,
    fillerUserId: fillerUserId?.toString() ?? null,
    fillerName,
    members: groupMembers.map((m) => ({ id: m.studentId.toString(), name: m.student.fullName })),
  };
}

export async function canWriteGroupWork(user: CurrentUser, groupId: string) {
  const access = await getGroupAccess(user, groupId);
  if (!access) return { ok: false as const, access: null };
  if (!access.isFiller) return { ok: false as const, access };
  return { ok: true as const, access };
}
