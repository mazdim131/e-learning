import { z } from "zod";
import { prisma } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/server";

export const productPayloadSchema = z.object({
  brand: z.string().max(80).default(""),
  composition: z.string().max(1000).default(""),
  additives_raw: z.string().max(500).default(""),
  baseVersion: z.number().int().positive(),
});

export type ProductPayload = z.infer<typeof productPayloadSchema>;

export function makeGroupId(classId: string | bigint, groupName: string): string {
  const safe = groupName.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "").slice(0, 60) || "tanpa-kelompok";
  return `${classId.toString()}--${safe}`;
}

export function parseGroupId(groupId: string): { classId: bigint; groupSlug: string } | null {
  const idx = groupId.indexOf("--");
  if (idx <= 0) return null;
  try {
    const classId = BigInt(groupId.slice(0, idx));
    const groupSlug = groupId.slice(idx + 2);
    if (!groupSlug) return null;
    return { classId, groupSlug };
  } catch {
    return null;
  }
}

export function slugGroupName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "").slice(0, 60) || "tanpa-kelompok";
}

/**
 * Otorisasi: murid harus anggota kelas & kelompok yang sama; guru harus pemilik kelas.
 */
export async function canAccessGroup(user: CurrentUser, groupId: string): Promise<boolean> {
  const parsed = parseGroupId(groupId);
  if (!parsed) return false;
  const { classId, groupSlug } = parsed;

  if (user.role === "guru") {
    const cls = await prisma.class.findUnique({ where: { id: classId }, select: { teacherId: true } });
    return !!cls && cls.teacherId === user.id;
  }

  if (user.role === "murid") {
    const member = await prisma.classMember.findFirst({
      where: { classId, studentId: user.id },
      select: { groupName: true },
    });
    if (!member?.groupName) return false;
    return slugGroupName(member.groupName) === groupSlug;
  }

  return false;
}

export function emptyProducts(groupId: string) {
  return [1, 2, 3].map((position) => ({
    id: null as string | null,
    groupId,
    position,
    brand: "",
    composition: "",
    additives_raw: "",
    updated_by: null as string | null,
    version: 1,
    updated_at: null as string | null,
  }));
}
