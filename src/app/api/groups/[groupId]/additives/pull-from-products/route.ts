import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { canAccessGroup } from "@/lib/lkpd/group-products";

function splitAdditives(raw: string): string[] {
  if (!raw) return [];
  const parts = raw.split(",").map((s) => s.trim()).filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const k = p.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(p);
  }
  return out;
}

export async function POST(_req: Request, ctx: { params: Promise<{ groupId: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { groupId } = await ctx.params;
  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const [products, existing] = await Promise.all([
    prisma.groupProduct.findMany({ where: { groupId }, orderBy: { position: "asc" } }),
    prisma.groupAdditive.findMany({ where: { groupId } }),
  ]);

  const existingKeys = new Set(existing.map((r) => `${r.productPosition}::${r.name.trim().toLowerCase()}`));
  const desiredKeys = new Set<string>();
  const toCreate: { productPosition: number; name: string }[] = [];

  for (const p of products) {
    if (!p.brand.trim() && !p.additivesRaw.trim()) continue;
    for (const name of splitAdditives(p.additivesRaw)) {
      const key = `${p.position}::${name.toLowerCase()}`;
      if (desiredKeys.has(key)) continue;
      desiredKeys.add(key);
      if (!existingKeys.has(key)) toCreate.push({ productPosition: p.position, name });
    }
  }

  const currentCount = existing.length;
  const maxToAdd = Math.max(0, 40 - currentCount);
  const willCreate = toCreate.slice(0, maxToAdd);

  if (willCreate.length > 0) {
    await prisma.groupAdditive.createMany({
      data: willCreate.map((r) => ({
        groupId,
        productPosition: r.productPosition,
        name: r.name,
        insCode: "",
        category: null,
        functionText: "",
        origin: null,
        source: "auto",
        version: 1,
        updatedBy: user.fullName,
      })),
    });
  }

  const rows = await prisma.groupAdditive.findMany({
    where: { groupId },
    orderBy: [{ productPosition: "asc" }, { id: "asc" }],
  });

  const added = willCreate.length;
  const already = desiredKeys.size - added;
  const stale = existing.filter((r) => r.source === "auto" && r.name.trim() && !desiredKeys.has(`${r.productPosition}::${r.name.trim().toLowerCase()}`)).length;

  return NextResponse.json({
    summary: { added, existing: already, stale, capped: toCreate.length > willCreate.length },
    additives: rows.map((row) => ({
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
    })),
  });
}
