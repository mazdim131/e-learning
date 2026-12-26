import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/server";
import { prisma } from "@/lib/db";
import { canAccessGroup, productPayloadSchema } from "@/lib/lkpd/group-products";

export async function PUT(
  req: Request,
  ctx: { params: Promise<{ groupId: string; position: string }> }
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { groupId, position: posStr } = await ctx.params;
  const position = Number(posStr);
  if (!Number.isInteger(position) || position < 1 || position > 4) {
    return NextResponse.json({ error: "Posisi tidak valid" }, { status: 400 });
  }

  const allowed = await canAccessGroup(user, groupId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }

  const parsed = productPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validasi gagal", issues: parsed.error.flatten() }, { status: 400 });
  }

  const { brand, composition, additives_raw, baseVersion } = parsed.data;
  const updatedBy = user.fullName;

  const existing = await prisma.groupProduct.findUnique({
    where: { groupId_position: { groupId, position } },
  });

  if (!existing) {
    // Baris baru: terima jika baseVersion === 1 (state awal klien)
    if (baseVersion !== 1) {
      return NextResponse.json(
        { error: "Konflik versi", current: null },
        { status: 409 }
      );
    }
    const created = await prisma.groupProduct.create({
      data: { groupId, position, brand, composition, additivesRaw: additives_raw, updatedBy, version: 1 },
    });
    return NextResponse.json({
      product: {
        id: created.id.toString(),
        groupId: created.groupId,
        position: created.position,
        brand: created.brand,
        composition: created.composition,
        additives_raw: created.additivesRaw,
        updated_by: created.updatedBy,
        version: created.version,
        updated_at: created.updatedAt.toISOString(),
      },
    });
  }

  if (existing.version !== baseVersion) {
    return NextResponse.json(
      {
        error: "Konflik versi",
        current: {
          id: existing.id.toString(),
          groupId: existing.groupId,
          position: existing.position,
          brand: existing.brand,
          composition: existing.composition,
          additives_raw: existing.additivesRaw,
          updated_by: existing.updatedBy,
          version: existing.version,
          updated_at: existing.updatedAt.toISOString(),
        },
      },
      { status: 409 }
    );
  }

  const updated = await prisma.groupProduct.update({
    where: { groupId_position: { groupId, position } },
    data: {
      brand,
      composition,
      additivesRaw: additives_raw,
      updatedBy,
      version: { increment: 1 },
    },
  });

  return NextResponse.json({
    product: {
      id: updated.id.toString(),
      groupId: updated.groupId,
      position: updated.position,
      brand: updated.brand,
      composition: updated.composition,
      additives_raw: updated.additivesRaw,
      updated_by: updated.updatedBy,
      version: updated.version,
      updated_at: updated.updatedAt.toISOString(),
    },
  });
}
