// @ts-expect-error -- .ts extension needed for node --experimental-strip-types test runner; Next/TS bundler resolves it fine
import { parseAdditives, type GroupProductRow } from "./parse-additives.ts";

export const ADDITIVE_CATEGORIES = [
  "pewarna",
  "pemanis",
  "pengawet",
  "penguat_rasa",
  "pengental_pengemulsi",
  "pengatur_keasaman",
  "antioksidan",
  "lainnya",
] as const;

export type AdditiveCategory = (typeof ADDITIVE_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<AdditiveCategory, string> = {
  pewarna: "Pewarna",
  pemanis: "Pemanis",
  pengawet: "Pengawet",
  penguat_rasa: "Penguat rasa",
  pengental_pengemulsi: "Pengental/pengemulsi",
  pengatur_keasaman: "Pengatur keasaman",
  antioksidan: "Antioksidan",
  lainnya: "Lainnya",
};

export const ORIGIN_OPTIONS = ["alami", "sintetis"] as const;
export type AdditiveOrigin = (typeof ORIGIN_OPTIONS)[number];

export type GroupAdditiveRow = {
  id?: string;
  productPosition: number; // 1-4
  name: string;
  insCode: string;
  category: AdditiveCategory | "";
  functionText: string;
  origin: AdditiveOrigin | "";
  source: "auto" | "manual";
  version: number;
  updatedBy?: string | null;
  updatedAt?: string | null;
  // client-only flags
  dirty?: boolean;
  saving?: boolean;
  conflict?: { server: GroupAdditiveRow; local: GroupAdditiveRow } | null;
  lastEditedByOther?: string | null;
  staleFromLayar2?: boolean; // auto row no longer present in Layar 2
};

export function normalizeInsCode(input: string): string {
  const raw = input.trim();
  if (!raw) return "";
  // accept "INS 102", "E102", "102", "160a" (case-insensitive)
  const cleaned = raw.replace(/^ins\s*/i, "").replace(/^e\s*/i, "").trim().toLowerCase();
  return cleaned;
}

export function isValidInsCode(input: string): boolean {
  const n = normalizeInsCode(input);
  if (!n) return true; // empty is allowed
  return /^\d{3,4}[a-z]?$/.test(n);
}

export function formatInsDisplay(input: string): string {
  const n = normalizeInsCode(input);
  return n;
}

export type ChartSegment = { productPosition: number; brand: string; count: number };
export type ChartBar = { category: AdditiveCategory; label: string; total: number; segments: ChartSegment[] };

export function computeChartData(
  rows: GroupAdditiveRow[],
  products: GroupProductRow[],
): ChartBar[] {
  const brandByPos = new Map<number, string>();
  for (const p of products) brandByPos.set(p.position, p.brand.trim() || `Produk ${p.position}`);

  // Only count rows where category is selected (spec: "Baris yang belum dipilih tidak dihitung di grafik")
  const counted = rows.filter((r) => r.category !== "" && r.name.trim().length > 0);

  return ADDITIVE_CATEGORIES.map((cat) => {
    const byProduct = new Map<number, number>();
    for (const r of counted) {
      if (r.category !== cat) continue;
      byProduct.set(r.productPosition, (byProduct.get(r.productPosition) ?? 0) + 1);
    }
    const segments: ChartSegment[] = [];
    for (const p of products) {
      const count = byProduct.get(p.position) ?? 0;
      if (count > 0) segments.push({ productPosition: p.position, brand: brandByPos.get(p.position) ?? `Produk ${p.position}`, count });
    }
    // also include segments for positions not in products list but present (defensive)
    for (const [pos, count] of byProduct.entries()) {
      if (products.some((p) => p.position === pos)) continue;
      if (count > 0) segments.push({ productPosition: pos, brand: `Produk ${pos}`, count });
    }
    const total = segments.reduce((s, x) => s + x.count, 0);
    return { category: cat, label: CATEGORY_LABELS[cat], total, segments };
  });
}

export type PullSummary = { added: number; existing: number; stale: number; rows: GroupAdditiveRow[] };

/**
 * Pull additives from Layar 2 products.
 * - split additives_raw by comma, trim, dedup case-insensitive
 * - create auto rows for new additives (per product+name key)
 * - do NOT overwrite or delete manual rows
 * - do NOT overwrite existing auto rows that were edited? (spec says don't overwrite rows already edited by student; we treat any existing row with same key as "exists")
 * - mark auto rows no longer in Layar 2 as staleFromLayar2
 */
export function pullFromProducts(
  currentRows: GroupAdditiveRow[],
  products: GroupProductRow[],
): PullSummary {
  const next = currentRows.map((r) => ({ ...r }));
  let added = 0;
  let existing = 0;
  let stale = 0;

  // Build set of desired keys from Layar 2 (per productPosition + normalized name)
  const desired = new Map<string, { productPosition: number; name: string }>();
  for (const p of products) {
    if (!p.brand.trim() && !p.additivesRaw.trim()) continue;
    const names = parseAdditives(p.additivesRaw);
    for (const name of names) {
      const key = `${p.position}::${name.toLowerCase()}`;
      if (!desired.has(key)) desired.set(key, { productPosition: p.position, name });
    }
  }

  // Mark stale auto rows
  for (const row of next) {
    if (row.source !== "auto") continue;
    const key = `${row.productPosition}::${row.name.trim().toLowerCase()}`;
    if (row.name.trim() && !desired.has(key)) {
      if (!row.staleFromLayar2) stale++;
      row.staleFromLayar2 = true;
    } else {
      row.staleFromLayar2 = false;
    }
  }

  // Add missing
  for (const val of desired.values()) {
    const found = next.some((r) => r.productPosition === val.productPosition && r.name.trim().toLowerCase() === val.name.toLowerCase());
    if (found) {
      existing++;
      continue;
    }
    next.push({
      productPosition: val.productPosition,
      name: val.name,
      insCode: "",
      category: "",
      functionText: "",
      origin: "",
      source: "auto",
      version: 1,
      dirty: true,
    });
    added++;
  }

  // Sort: by productPosition then auto before manual? keep stable-ish: productPosition, then existing order
  next.sort((a, b) => a.productPosition - b.productPosition || (a.source === b.source ? 0 : a.source === "auto" ? -1 : 1));
  return { added, existing, stale, rows: next };
}

export function isAdditiveRowComplete(row: GroupAdditiveRow): boolean {
  return row.name.trim().length > 0 && row.category !== "" && row.functionText.trim().length > 0 && row.origin !== "";
}

export function validateAdditivesForProducts(
  rows: GroupAdditiveRow[],
  products: GroupProductRow[],
): { ok: boolean; message: string; missingProducts: string[] } {
  const activeProducts = products.filter((p) => p.brand.trim() || p.composition.trim() || p.additivesRaw.trim());
  const missing: string[] = [];
  for (const p of activeProducts) {
    const hasComplete = rows.some((r) => r.productPosition === p.position && isAdditiveRowComplete(r));
    if (!hasComplete) {
      missing.push(p.brand.trim() || `Produk ${p.position}`);
    }
  }
  // also if there are no active products, don't block (but Layar 2 gating should handle)
  return { ok: true, message: "", missingProducts: [] };
}
