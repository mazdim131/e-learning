import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { canAccessGroup } from "@/lib/lkpd/group-products";

const CATEGORIES = ["pewarna", "pemanis", "pengawet", "penguat_rasa", "pengental_pengemulsi", "pengatur_keasaman", "antioksidan", "lainnya"] as const;
const ORIGINS = ["alami", "sintetis"] as const;
const SOURCES = ["auto", "manual"] as const;

const createSchema = z.object({
  productPosition: z.number().int().min(1).max(4),
  name: z.string().max(100).default(""),
  insCode: z.string().max(20).default(""),
  category: z.enum(CATEGORIES).nullable().optional(),
  functionText: z.string().max(200).default(""),
  origin: z.enum(ORIGINS).nullable().optional(),
  source: z.enum(SOURCES).default("manual"),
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

export async function GET(_req: Request, ctx: { params: Promise<{ groupId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId } = await ctx.params;
  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await prisma.groupAdditive.findMany({
    where: { groupId },
    orderBy: [{ productPosition: "asc" }, { id: "asc" }],
  });
  return NextResponse.json({ additives: rows.map(toDto) });
}

export async function POST(req: Request, ctx: { params: Promise<{ groupId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId } = await ctx.params;
  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 }); }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Validasi gagal", issues: parsed.error.flatten() }, { status: 400 });

  const count = await prisma.groupAdditive.count({ where: { groupId } });
  if (count >= 40) return NextResponse.json({ error: "Maksimal 40 baris per kelompok." }, { status: 400 });

  const row = await prisma.groupAdditive.create({
    data: {
      groupId,
      productPosition: parsed.data.productPosition,
      name: parsed.data.name,
      insCode: parsed.data.insCode,
      category: parsed.data.category ?? null,
      functionText: parsed.data.functionText,
      origin: parsed.data.origin ?? null,
      source: parsed.data.source,
      updatedBy: user.fullName,
      version: 1,
    },
  });

  return NextResponse.json({ additive: toDto(row) }, { status: 201 });
}
