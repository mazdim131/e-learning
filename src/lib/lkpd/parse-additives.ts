/**
 * Parse daftar zat aditif dari input teks (dipisah koma).
 * - trim spasi
 * - buang entri kosong
 * - hapus duplikat tanpa memperhatikan huruf besar-kecil (pertahankan kemunculan pertama)
 */
export function parseAdditives(raw: string): string[] {
  if (!raw) return [];
  const parts = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const seen = new Set<string>();
  const out: string[] = [];
  for (const p of parts) {
    const key = p.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

export type GroupProductRow = {
  position: number; // 1-4
  brand: string;
  composition: string;
  additivesRaw: string;
};

export const MIN_PRODUCTS_REQUIRED = 3;
export const MAX_PRODUCTS = 4;

export function isProductRowComplete(row: GroupProductRow): boolean {
  return row.brand.trim().length > 0 && row.composition.trim().length > 0 && row.additivesRaw.trim().length > 0;
}

export function isProductRowEmpty(row: GroupProductRow): boolean {
  return row.brand.trim().length === 0 && row.composition.trim().length === 0 && row.additivesRaw.trim().length === 0;
}

/**
 * Gating untuk tombol Lanjut:
 * - minimal 3 baris lengkap (nama merk, komposisi, zat aditif terisi)
 * - baris ke-4 opsional, tapi jika sebagian terisi wajib dilengkapi
 */
export function validateGroupProducts(rows: GroupProductRow[]): { ok: boolean; message: string } {
  const completeCount = rows.filter(isProductRowComplete).length;
  const partialRows = rows.filter((r) => !isProductRowEmpty(r) && !isProductRowComplete(r));

  if (partialRows.length > 0) {
    return { ok: false, message: "Ada baris produk yang belum lengkap. Lengkapi Nama Merk, Komposisi, dan Zat Aditif, atau kosongkan baris tersebut." };
  }
  if (completeCount < MIN_PRODUCTS_REQUIRED) {
    return { ok: false, message: `Isi minimal ${MIN_PRODUCTS_REQUIRED} produk (Nama Merk, Komposisi, dan Zat Aditif) sebelum lanjut.` };
  }
  return { ok: true, message: "" };
}

export function makeEmptyProductRows(): GroupProductRow[] {
  return [1, 2, 3].map((position) => ({ position, brand: "", composition: "", additivesRaw: "" }));
}
