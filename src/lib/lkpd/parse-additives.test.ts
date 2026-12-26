import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error - node --experimental-strip-types resolves .ts extension at runtime
import { parseAdditives, validateGroupProducts, makeEmptyProductRows, type GroupProductRow } from "./parse-additives.ts";

test("parseAdditives: memisah koma, trim spasi, buang kosong, hapus duplikat case-insensitive", () => {
  assert.deepEqual(parseAdditives("MSG, tartrazin, natrium benzoat"), ["MSG", "tartrazin", "natrium benzoat"]);
  assert.deepEqual(parseAdditives(" MSG ,  tartrazin , , natrium benzoat  "), ["MSG", "tartrazin", "natrium benzoat"]);
  assert.deepEqual(parseAdditives("MSG, msg, Tartrazin, TARTRAZIN"), ["MSG", "Tartrazin"]);
  assert.deepEqual(parseAdditives(""), []);
  assert.deepEqual(parseAdditives("   ,  , "), []);
});

test("validateGroupProducts: minimal 3 produk lengkap", () => {
  const rows = makeEmptyProductRows();
  assert.equal(validateGroupProducts(rows).ok, false);

  rows[0] = { position: 1, brand: "A", composition: "gula", additivesRaw: "MSG" };
  rows[1] = { position: 2, brand: "B", composition: "garam", additivesRaw: "tartrazin" };
  assert.equal(validateGroupProducts(rows).ok, false); // baru 2

  rows[2] = { position: 3, brand: "C", composition: "air", additivesRaw: "natrium benzoat" };
  assert.equal(validateGroupProducts(rows).ok, true); // 3 lengkap
});

test("validateGroupProducts: baris ke-4 opsional tapi kalau sebagian terisi harus lengkap", () => {
  const rows: GroupProductRow[] = [
    { position: 1, brand: "A", composition: "gula", additivesRaw: "MSG" },
    { position: 2, brand: "B", composition: "garam", additivesRaw: "tartrazin" },
    { position: 3, brand: "C", composition: "air", additivesRaw: "natrium benzoat" },
    { position: 4, brand: "D", composition: "", additivesRaw: "" }, // sebagian terisi
  ];
  const res = validateGroupProducts(rows);
  assert.equal(res.ok, false);
  assert.match(res.message, /belum lengkap/i);

  rows[3] = { position: 4, brand: "D", composition: "tepung", additivesRaw: "sorbitol" };
  assert.equal(validateGroupProducts(rows).ok, true);
});
