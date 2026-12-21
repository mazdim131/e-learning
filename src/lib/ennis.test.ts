import test from "node:test";
import assert from "node:assert/strict";
// @ts-ignore - node --experimental-strip-types resolves .ts extension at runtime
import { calcHakeGain, calcStudentSummary, clampScore, hakeCategory, type EnnisIndicatorDef } from "./ennis.ts";

test("clampScore clamps to range and rounds", () => {
  assert.equal(clampScore(-1, 12), 0);
  assert.equal(clampScore(13, 12), 12);
  assert.equal(clampScore(3.6, 12), 4);
});

test("calcHakeGain normal case", () => {
  assert.equal(calcHakeGain(30, 45, 60), 0.5);
});

test("calcHakeGain high/medium/low categories", () => {
  assert.equal(hakeCategory(calcHakeGain(0, 42, 60)), "Tinggi"); // 0.7
  assert.equal(hakeCategory(calcHakeGain(0, 30, 60)), "Sedang"); // 0.5
  assert.equal(hakeCategory(calcHakeGain(0, 12, 60)), "Rendah"); // 0.2
});

test("calcHakeGain handles zero denominator safely", () => {
  assert.equal(calcHakeGain(60, 60, 60), 1); // already perfect
  assert.equal(calcHakeGain(60, 50, 60), null); // no room but not perfect
});

test("calcHakeGain returns null for invalid maxScore", () => {
  assert.equal(calcHakeGain(10, 20, 0), null);
});

test("calcStudentSummary computes totals and gain", () => {
  const indicators: EnnisIndicatorDef[] = [
    { id: "1", code: "A", name: "A", maxScore: 12 },
    { id: "2", code: "B", name: "B", maxScore: 12 },
  ];
  const summary = calcStudentSummary(indicators, [
    { indicatorId: "1", pretest: 6, posttest: 9 },
    { indicatorId: "2", pretest: 6, posttest: 9 },
  ]);
  assert.equal(summary.pretestScore, 12);
  assert.equal(summary.posttestScore, 18);
  assert.equal(summary.maxScore, 24);
  assert.equal(summary.gain, 0.5);
  assert.equal(summary.category, "Sedang");
});
