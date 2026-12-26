import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { canAccessGroup } from "@/lib/lkpd/group-products";

const CATEGORIES = ["pewarna", "pemanis", "pengawet", "penguat_rasa", "pengental_pengemulsi", "pengatur_keasaman", "antioksidan", "lainnya"] as const;
const ORIGINS = ["alami", "sintetis"] as const;

const patchSchema = z.object({
  productPosition: z.number().int().min(1).max(4).optional(),
  name: z.string().max(100).optional(),
  insCode: z.string().max(20).optional(),
  category: z.enum(CATEGORIES).nullable().optional(),
  functionText: z.string().max(200).optional(),
  origin: z.enum(ORIGINS).nullable().optional(),
  baseVersion: z.number().int().positive(),
});

function toDto(row: { id: bigint; groupId: string; productPosition: number; name: string; insCode: string; category: string | null; functionText: string; origin: string | null; source: string; version: number; updatedBy: string | null; updatedAt: Date }) {
  return {
    id: row.id.toString(),
    group_id: row.groupId,
    productPosition: row.productPosition,
    name: row.name,
    insCode: row.insCode,
    category: row.category,
    functionText: row.functionText,
    origin: row.origin,
    source: row.source,
    version: row.version,
    updated_by: row.updatedBy,
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function PATCH(req: Request, ctx: { params: Promise<{ groupId: string; id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId, id } = await ctx.params;
  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let rowId: bigint;
  try { rowId = BigInt(id); } catch { return NextResponse.json({ error: "ID tidak valid" }, { status: 400 }); }

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 }); }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validasi gagal", issues: parsed.error.flatten() }, { status: 400 });

  const existing = await prisma.groupAdditive.findFirst({ where: { id: rowId, groupId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (existing.version !== parsed.data.baseVersion) {
    return NextResponse.json({ error: "Konflik versi", current: toDto(existing) }, { status: 409 });
  }

  const { baseVersion: _baseVersion, ...data } = parsed.data;
  void _baseVersion;
  const updated = await prisma.groupAdditive.update({
    where: { id: rowId },
    data: {
      ...data,
      updatedBy: user.fullName,
      version: { increment: 1 },
    },
  });

  return NextResponse.json({ additive: toDto(updated) });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ groupId: string; id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId, id } = await ctx.params;
  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let rowId: bigint;
  try { rowId = BigInt(id); } catch { return NextResponse.json({ error: "ID tidak valid" }, { status: 400 }); }

  const existing = await prisma.groupAdditive.findFirst({ where: { id: rowId, groupId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.groupAdditive.delete({ where: { id: rowId } });
  return NextResponse.json({ ok: true });
}
