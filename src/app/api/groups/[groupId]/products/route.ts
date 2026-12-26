import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { canAccessGroup, emptyProducts } from "@/lib/lkpd/group-products";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ groupId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId } = await ctx.params;
  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const rows = await prisma.groupProduct.findMany({
    where: { groupId },
    orderBy: { position: "asc" },
  });

  const base = emptyProducts(groupId);
  for (const row of rows) {
    const idx = row.position - 1;
    if (idx >= 0 && idx < base.length) {
      base[idx] = {
        id: row.id.toString(),
        groupId: row.groupId,
        position: row.position,
        brand: row.brand,
        composition: row.composition,
        additives_raw: row.additivesRaw,
        updated_by: row.updatedBy,
        version: row.version,
        updated_at: row.updatedAt.toISOString(),
      };
    } else if (row.position === 4) {
      base.push({
        id: row.id.toString(),
        groupId: row.groupId,
        position: row.position,
        brand: row.brand,
        composition: row.composition,
        additives_raw: row.additivesRaw,
        updated_by: row.updatedBy,
        version: row.version,
        updated_at: row.updatedAt.toISOString(),
      });
    }
  }

  return NextResponse.json({ products: base });
}
