import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { getGroupAccess } from "@/lib/lkpd/group-work";

const schema = z.object({ fillerUserId: z.string().min(1) });

export async function PATCH(req: Request, ctx: { params: Promise<{ groupId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId } = await ctx.params;
  const access = await getGroupAccess(user, groupId);
  if (!access) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!access.isTeacher) return NextResponse.json({ error: "Hanya guru kelas yang boleh menetapkan pengisi." }, { status: 403 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validasi gagal" }, { status: 400 });

  let fillerUserId: bigint;
  try { fillerUserId = BigInt(parsed.data.fillerUserId); } catch { return NextResponse.json({ error: "ID tidak valid" }, { status: 400 }); }

  if (!access.members.some((m) => m.id === fillerUserId.toString())) {
    return NextResponse.json({ error: "Pengisi harus anggota kelompok ini." }, { status: 400 });
  }

  await prisma.groupSettings.upsert({
    where: { groupId },
    create: { groupId, fillerUserId, updatedBy: user.fullName },
    update: { fillerUserId, updatedBy: user.fullName },
  });

  return NextResponse.json({ ok: true, fillerUserId: fillerUserId.toString() });
}
