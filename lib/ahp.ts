// Analytic Hierarchy Process (Saaty). Pure functions – usable on client and server.

// Random consistency index (Saaty) for n = 1..15
const RI = [0, 0, 0, 0.58, 0.9, 1.12, 1.24, 1.32, 1.41, 1.45, 1.49, 1.51, 1.48, 1.56, 1.57, 1.59];

export const SAATY_LABELS: Record<number, string> = {
  1: "Equal importance",
  2: "Equal–moderate",
  3: "Moderate importance",
  4: "Moderate–strong",
  5: "Strong importance",
  6: "Strong–very strong",
  7: "Very strong importance",
  8: "Very–extreme",
  9: "Extreme importance",
};

/**
 * Build a reciprocal matrix from upper-triangle judgements.
 * judgements[`${i}-${j}`] (i < j) is a signed Saaty value:
 *   +k  → item i is k times as important as item j
 *   -k  → item j is k times as important as item i
 *   1/0 → equal
 */
export function matrixFromJudgements(n: number, judgements: Record<string, number>): number[][] {
  const m = Array.from({ length: n }, () => Array(n).fill(1));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const v = judgements[`${i}-${j}`] ?? 1;
      const val = v === 0 || v === 1 || v === -1 ? 1 : v > 0 ? v : 1 / Math.abs(v);
      m[i][j] = val;
      m[j][i] = 1 / val;
    }
  }
  return m;
}

export interface AhpResult {
  weights: number[]; // sum to 1
  lambdaMax: number;
  ci: number;
  cr: number;
  consistent: boolean;
}

/** Principal eigenvector by power iteration, plus consistency ratio. */
export function ahp(matrix: number[][]): AhpResult {
  const n = matrix.length;
  if (n === 0) return { weights: [], lambdaMax: 0, ci: 0, cr: 0, consistent: true };
  if (n === 1) return { weights: [1], lambdaMax: 1, ci: 0, cr: 0, consistent: true };
  let w = Array(n).fill(1 / n);
  for (let iter = 0; iter < 200; iter++) {
    const next = matrix.map((row) => row.reduce((s, a, j) => s + a * w[j], 0));
    const sum = next.reduce((a, b) => a + b, 0);
    const norm = next.map((x) => x / sum);
    const diff = norm.reduce((s, x, i) => s + Math.abs(x - w[i]), 0);
    w = norm;
    if (diff < 1e-10) break;
  }
  const aw = matrix.map((row) => row.reduce((s, a, j) => s + a * w[j], 0));
  const lambdaMax = aw.reduce((s, x, i) => s + x / w[i], 0) / n;
  const ci = (lambdaMax - n) / (n - 1);
  const ri = RI[n] ?? 1.59;
  const cr = ri === 0 ? 0 : ci / ri;
  return { weights: w, lambdaMax, ci, cr, consistent: cr <= 0.1 };
}

/** Convert weights (sum 1) into percentages rounded to 1 decimal that add to 100. */
export function toPercent(weights: number[]): number[] {
  const raw = weights.map((w) => w * 100);
  const rounded = raw.map((x) => Math.round(x * 10) / 10);
  const diff = Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10) / 10;
  if (rounded.length && diff !== 0) {
    const idx = raw.indexOf(Math.max(...raw));
    rounded[idx] = Math.round((rounded[idx] + diff) * 10) / 10;
  }
  return rounded;
}
