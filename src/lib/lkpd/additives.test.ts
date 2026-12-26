import test from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error - node --experimental-strip-types resolves .ts extension at runtime
import { normalizeInsCode, isValidInsCode, computeChartData, pullFromProducts, validateAdditivesForProducts, type GroupAdditiveRow } from "./additives.ts";
import type { GroupProductRow } from "./parse-additives.ts";

test("normalisasi kode INS", () => {
  assert.equal(normalizeInsCode("102"), "102");
  assert.equal(normalizeInsCode("INS 102"), "102");
  assert.equal(normalizeInsCode("E102"), "102");
  assert.equal(normalizeInsCode("160a"), "160a");
  assert.equal(normalizeInsCode("  E 330  "), "330");
  assert.equal(isValidInsCode("102"), true);
  assert.equal(isValidInsCode("160a"), true);
  assert.equal(isValidInsCode(""), true); // kosong boleh
  assert.equal(isValidInsCode("abc"), false);
  assert.equal(isValidInsCode("12"), false);
});

test("computeChartData agregasi golongan x produk", () => {
  const products: GroupProductRow[] = [
    { position: 1, brand: "A", composition: "", additivesRaw: "" },
    { position: 2, brand: "B", composition: "", additivesRaw: "" },
  ];
  const rows: GroupAdditiveRow[] = [
    { productPosition: 1, name: "Tartrazin", insCode: "102", category: "pewarna", functionText: "warna", origin: "sintetis", source: "auto", version: 1 },
    { productPosition: 1, name: "MSG", insCode: "621", category: "penguat_rasa", functionText: "rasa", origin: "sintetis", source: "auto", version: 1 },
    { productPosition: 2, name: "Karamel", insCode: "150", category: "pewarna", functionText: "warna", origin: "alami", source: "manual", version: 1 },
    { productPosition: 2, name: "X", insCode: "", category: "", functionText: "", origin: "", source: "manual", version: 1 }, // belum dipilih, tidak dihitung
  ];
  const chart = computeChartData(rows, products);
  const pewarna = chart.find((c) => c.category === "pewarna")!;
  assert.equal(pewarna.total, 2);
  assert.deepEqual(pewarna.segments, [
    { productPosition: 1, brand: "A", count: 1 },
    { productPosition: 2, brand: "B", count: 1 },
  ]);
  const penguat = chart.find((c) => c.category === "penguat_rasa")!;
  assert.equal(penguat.total, 1);
  assert.deepEqual(penguat.segments, [{ productPosition: 1, brand: "A", count: 1 }]);
  const pemanis = chart.find((c) => c.category === "pemanis")!;
  assert.equal(pemanis.total, 0);
});

test("pullFromProducts tidak menimpa baris manual dan menandai auto yang hilang", () => {
  const products: GroupProductRow[] = [
    { position: 1, brand: "A", composition: "x", additivesRaw: "MSG, Tartrazin" },
  ];
  const current: GroupAdditiveRow[] = [
    { productPosition: 1, name: "MSG", insCode: "621", category: "penguat_rasa", functionText: "rasa", origin: "sintetis", source: "auto", version: 2 },
    { productPosition: 1, name: "Gula", insCode: "", category: "pemanis", functionText: "manis", origin: "alami", source: "manual", version: 1 },
    { productPosition: 1, name: "Natrium Benzoat", insCode: "211", category: "pengawet", functionText: "awet", origin: "sintetis", source: "auto", version: 1 },
  ];
  const res = pullFromProducts(current, products);
  // MSG exists -> existing, Tartrazin new -> added
  assert.equal(res.added, 1);
  assert.equal(res.existing, 1);
  // manual row tetap ada
  assert.ok(res.rows.some((r) => r.source === "manual" && r.name === "Gula"));
  // Natrium Benzoat (auto) tidak ada lagi di Layar 2 -> stale
  const stale = res.rows.find((r) => r.name === "Natrium Benzoat");
  assert.equal(stale?.staleFromLayar2, true);
  // MSG tidak jadi stale
  const msg = res.rows.find((r) => r.name === "MSG");
  assert.equal(msg?.staleFromLayar2, false);
  assert.equal(msg?.functionText, "rasa"); // tidak ditimpa
});

test("gating: setiap produk butuh minimal 1 baris lengkap", () => {
  const products: GroupProductRow[] = [
    { position: 1, brand: "A", composition: "x", additivesRaw: "MSG" },
    { position: 2, brand: "B", composition: "y", additivesRaw: "Gula" },
  ];
  const rows: GroupAdditiveRow[] = [
    { productPosition: 1, name: "MSG", insCode: "621", category: "penguat_rasa", functionText: "rasa", origin: "sintetis", source: "auto", version: 1 },
  ];
  const bad = validateAdditivesForProducts(rows, products);
  assert.equal(bad.ok, false);
  assert.match(bad.message, /B/);

  rows.push({ productPosition: 2, name: "Gula", insCode: "", category: "pemanis", functionText: "manis", origin: "alami", source: "auto", version: 1 });
  const ok = validateAdditivesForProducts(rows, products);
  assert.equal(ok.ok, true);
});

test("grafik tetap nol bila belum ada golongan dipilih", () => {
  const products: GroupProductRow[] = [
    { position: 1, brand: "A", composition: "x", additivesRaw: "MSG" },
    { position: 2, brand: "B", composition: "y", additivesRaw: "Gula" },
  ];
  const rows: GroupAdditiveRow[] = [
    { productPosition: 1, name: "MSG", insCode: "", category: "", functionText: "", origin: "", source: "auto", version: 1 },
    { productPosition: 2, name: "Gula", insCode: "", category: "", functionText: "", origin: "", source: "auto", version: 1 },
  ];
  const chart = computeChartData(rows, products);
  assert.ok(chart.every((b) => b.total === 0));
});

test("pullFromProducts mengisi nama+merk saja (kolom lain kosong) untuk baris auto baru", () => {
  const products: GroupProductRow[] = [{ position: 1, brand: "A", composition: "x", additivesRaw: "Tartrazin, MSG" }];
  const res = pullFromProducts([], products);
  assert.equal(res.added, 2);
  for (const r of res.rows) {
    assert.equal(r.source, "auto");
    assert.equal(r.insCode, "");
    assert.equal(r.category, "");
    assert.equal(r.functionText, "");
    assert.equal(r.origin, "");
    assert.ok(r.name.length > 0);
  }
});
