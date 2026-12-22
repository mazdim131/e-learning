export type EnnisIndicatorDef = {
  id: string; // stable key (db id or code)
  code: string;
  name: string;
  taxonomy?: string;
  maxScore: number;
};

export type IndicatorScore = {
  indicatorId: string;
  pretest: number | null;
  posttest: number | null;
};

export type HakeCategory = "Tinggi" | "Sedang" | "Rendah" | "Belum ada";

export const DEFAULT_ENNIS_INDICATORS: EnnisIndicatorDef[] = [
  { id: "1",  code: "A1/B1",   name: "1. Elementary Clarification (Klarifikasi Dasar)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "2",  code: "A2/B2",   name: "1. Elementary Clarification (Klarifikasi Dasar)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "3",  code: "A3/B3",   name: "1. Elementary Clarification (Klarifikasi Dasar)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "4",  code: "A4/B4",   name: "2. Basic Support (Membangun Keterampilan Dasar)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "5",  code: "A5/B5",   name: "2. Basic Support (Membangun Keterampilan Dasar)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "6",  code: "A6/B6",   name: "2. Basic Support (Membangun Keterampilan Dasar)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "7",  code: "A7/B7",   name: "3. Inference (Menyimpulkan)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "8",  code: "A8/B8",   name: "3. Inference (Menyimpulkan)", taxonomy: "C4 (Menganalisis)", maxScore: 4 },
  { id: "9",  code: "A9/B9",   name: "3. Inference (Menyimpulkan)", taxonomy: "C5 (Mengevaluasi)", maxScore: 4 },
  { id: "10", code: "A10/B10", name: "4. Advanced Clarification (Klarifikasi Lanjut)", taxonomy: "C5 (Mengevaluasi)", maxScore: 4 },
  { id: "11", code: "A11/B11", name: "4. Advanced Clarification (Klarifikasi Lanjut)", taxonomy: "C5 (Mengevaluasi)", maxScore: 4 },
  { id: "12", code: "A12/B12", name: "4. Advanced Clarification (Klarifikasi Lanjut)", taxonomy: "C5 (Mengevaluasi)", maxScore: 4 },
  { id: "13", code: "A13/B13", name: "5. Strategy and Tactics (Strategi dan Taktik)", taxonomy: "C5 (Mengevaluasi)", maxScore: 4 },
  { id: "14", code: "A14/B14", name: "5. Strategy and Tactics (Strategi dan Taktik)", taxonomy: "C6 (Mencipta)", maxScore: 4 },
  { id: "15", code: "A15/B15", name: "5. Strategy and Tactics (Strategi dan Taktik)", taxonomy: "C6 (Mencipta)", maxScore: 4 },
];

export function clampScore(value: number, maxScore: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) return 0;
  return Math.min(maxScore, Math.max(0, Math.round(value)));
}

export function calcTotal(scores: Array<number | null | undefined>): number {
  return scores.reduce<number>((sum, v) => sum + (typeof v === "number" && Number.isFinite(v) ? v : 0), 0);
}

export function calcHakeGain(pretestScore: number, posttestScore: number, maxScore: number): number | null {
  if (maxScore <= 0) return null;
  const denom = maxScore - pretestScore;
  if (denom === 0) {
    // No room to improve. If posttest also max, treat as perfect (1) else 0.
    if (posttestScore >= maxScore && pretestScore >= maxScore) return 1;
    return null;
  }
  const g = (posttestScore - pretestScore) / denom;
  if (!Number.isFinite(g)) return null;
  return Math.round(g * 1000) / 1000; // 3 decimals
}

export function hakeCategory(g: number | null): HakeCategory {
  if (g === null) return "Belum ada";
  if (g >= 0.7) return "Tinggi";
  if (g >= 0.3) return "Sedang";
  return "Rendah";
}

export function calcStudentSummary(indicators: EnnisIndicatorDef[], scores: IndicatorScore[]) {
  const byId = new Map(scores.map((s) => [s.indicatorId, s]));
  const preVals: Array<number | null> = [];
  const postVals: Array<number | null> = [];
  let maxTotal = 0;

  for (const ind of indicators) {
    maxTotal += ind.maxScore;
    const s = byId.get(ind.id);
    preVals.push(typeof s?.pretest === "number" ? clampScore(s.pretest, ind.maxScore) : null);
    postVals.push(typeof s?.posttest === "number" ? clampScore(s.posttest, ind.maxScore) : null);
  }

  const hasAnyPre = preVals.some((v) => v !== null);
  const hasAnyPost = postVals.some((v) => v !== null);
  const pretestScore = calcTotal(preVals);
  const posttestScore = calcTotal(postVals);
  const g = hasAnyPre && hasAnyPost ? calcHakeGain(pretestScore, posttestScore, maxTotal) : null;

  return {
    pretestScore,
    posttestScore,
    maxScore: maxTotal,
    gain: g,
    category: hakeCategory(g),
    hasAnyPre,
    hasAnyPost,
  };
}
