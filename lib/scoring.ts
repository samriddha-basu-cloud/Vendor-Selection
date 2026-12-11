// Vendor evaluation engine – pure, deterministic, shared by server & client.
//
// Pillars: Technical (specs + qualification + past performance), Cost (head-wise P2P cost
// with price loading), Terms & Conditions (general / commercial / legal / HSE).
// Methods: weighted sum (QCBS), TOPSIS, L1 (lowest evaluated cost among technically qualified).
// Extras: mandatory-item disqualification, technical cut-off, tie detection + tie-breakers,
// Pareto (non-dominated) set, weight sensitivity and plain-language recommendation.

export type Rule = "min" | "max" | "exact" | "higher_better" | "lower_better" | "boolean" | "compliance";
export type Method = "weighted" | "topsis" | "l1";
export type Pillar = "technical" | "cost" | "terms";

export interface SpecItem {
  id: number;
  name: string;
  unit?: string | null;
  rule: Rule;
  required_value?: string | null;
  weight: number;
  mandatory: boolean;
}
export interface CostHead {
  id: number;
  name: string;
  weight: number;
}
export interface TermItem {
  id: number;
  title: string;
  category: string;
  response_type: "accept" | "numeric_higher" | "numeric_lower";
  expected_value?: string | null;
  weight: number;
  mandatory: boolean;
  loading_percent: number;
}
export interface QuoteInput {
  id: number;
  vendor_id: number;
  vendor_name: string;
  specs: Record<number, { offered_value?: string | null; compliance?: string | null; eval_score?: number | null }>;
  costs: Record<number, number | null | undefined>;
  terms: Record<number, { response?: string | null; value?: string | null; eval_score?: number | null }>;
  certifications: string[];
  performance: number | null; // 0..100 average of past quality records
  delivery_weeks?: number | null;
  validity_expired?: boolean;
}
export interface EvalConfig {
  main: Record<Pillar, number>;
  techSub: { specs: number; qualification: number; performance: number };
  costTotalShare: number; // % of cost score from total evaluated price (rest from head-wise scores)
  method: Method;
  techThreshold: number;
  tieThreshold: number;
  tieBreakers: string[];
  requiredCerts: string[];
  strictMandatory: boolean;
  excludeExpired: boolean;
}

export interface ItemScore {
  id: number;
  name: string;
  weight: number;
  auto: number;
  final: number;
  overridden: boolean;
  offered?: string | null;
  required?: string | null;
  note?: string;
  failed?: boolean;
}
export interface CostLine {
  id: number;
  name: string;
  weight: number;
  amount: number | null;
  loaded: boolean;
  evaluated: number;
  score: number;
}
export interface VendorResult {
  quotationId: number;
  vendorId: number;
  vendorName: string;
  technical: number;
  specScore: number;
  qualificationScore: number | null;
  performanceScore: number | null;
  cost: number;
  costHeadScore: number;
  costTotalScore: number;
  terms: number;
  termsByCategory: Record<string, number>;
  quotedTotal: number;
  evaluatedTotal: number;
  loadingPct: number;
  loadedHeads: string[];
  weighted: number;
  topsis: number;
  l1: number;
  score: number; // score under the selected method
  rank: number | null;
  qualified: boolean;
  disqualReasons: string[];
  flags: string[];
  specs: ItemScore[];
  costs: CostLine[];
  terms_: ItemScore[];
  deliveryWeeks: number | null;
}
export interface TieInfo {
  vendorIds: number[];
  names: string[];
  spread: number;
  resolvedBy: string;
  explanation: string;
}
export interface SensitivityPoint {
  weight: number;
  [vendor: string]: number;
}
export interface EvalResult {
  results: VendorResult[]; // ranked (qualified first, by rank), then disqualified
  winner: VendorResult | null;
  ties: TieInfo[];
  pareto: number[]; // quotation ids
  sensitivity: Record<Pillar, SensitivityPoint[]>;
  stability: Record<Pillar, { from: number; to: number; current: number } | null>;
  crossovers: { pillar: Pillar; atWeight: number; newLeader: string }[];
  methodRanks: { quotationId: number; vendorName: string; weighted: number | null; topsis: number | null; l1: number | null }[];
  recommendation: string[];
  config: EvalConfig;
}

const YES = /^(y|yes|true|1|provided|included|available|ok)$/i;
const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
export const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined) return null;
  const s = String(v).replace(/,/g, "").trim();
  if (!s) return null;
  const m = s.match(/^-?\d+(\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return Number.isFinite(n) ? n : null;
};
const round = (v: number, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
function wavg(items: { w: number; v: number }[]) {
  const tw = items.reduce((s, x) => s + Math.max(0, x.w), 0);
  if (tw <= 0) return items.length ? items.reduce((s, x) => s + x.v, 0) / items.length : 0;
  return items.reduce((s, x) => s + Math.max(0, x.w) * x.v, 0) / tw;
}
function complianceScore(c?: string | null, hasOffer?: boolean) {
  if (c === "comply") return 100;
  if (c === "deviate") return 50;
  if (c === "not_comply") return 0;
  return hasOffer ? 70 : 0;
}

/** Score one technical line item (0..100) */
export function scoreSpec(
  spec: SpecItem,
  resp: { offered_value?: string | null; compliance?: string | null } | undefined,
  peers: number[]
): { auto: number; failed: boolean; note?: string } {
  const offered = resp?.offered_value?.toString().trim() ?? "";
  const compliance = resp?.compliance ?? null;
  const req = spec.required_value?.toString().trim() ?? "";
  if (!offered && !compliance) return { auto: 0, failed: spec.mandatory, note: "No response" };
  if (compliance === "not_comply") return { auto: 0, failed: spec.mandatory, note: "Declared non-compliant" };

  const v = toNum(offered);
  const r = toNum(req);
  const numericRule = ["min", "max", "higher_better", "lower_better"].includes(spec.rule);
  if (numericRule && v === null) {
    const s = complianceScore(compliance, !!offered);
    return { auto: s, failed: spec.mandatory && s < 50, note: "Non-numeric offer – scored on compliance" };
  }
  switch (spec.rule) {
    case "min": {
      if (r === null) return { auto: relHigh(v!, peers), failed: false };
      if (v! >= r) return { auto: 100, failed: false };
      return { auto: clamp(r === 0 ? 0 : (100 * v!) / r), failed: spec.mandatory, note: `Below required ${req}` };
    }
    case "max": {
      if (r === null) return { auto: relLow(v!, peers), failed: false };
      if (v! <= r) return { auto: 100, failed: false };
      return { auto: clamp(v === 0 ? 0 : (100 * r) / v!), failed: spec.mandatory, note: `Exceeds limit ${req}` };
    }
    case "higher_better": {
      const s = relHigh(v!, peers);
      const fail = spec.mandatory && r !== null && v! < r;
      return { auto: s, failed: fail, note: fail ? `Below required ${req}` : undefined };
    }
    case "lower_better": {
      const s = relLow(v!, peers);
      const fail = spec.mandatory && r !== null && v! > r;
      return { auto: s, failed: fail, note: fail ? `Exceeds limit ${req}` : undefined };
    }
    case "boolean": {
      const required = YES.test(req);
      if (!required) return { auto: 100, failed: false };
      const has = YES.test(offered) || (!offered && compliance === "comply");
      return { auto: has ? 100 : 0, failed: spec.mandatory && !has, note: has ? undefined : "Required feature not offered" };
    }
    case "exact": {
      if (!req) {
        const s = complianceScore(compliance, !!offered);
        return { auto: s, failed: spec.mandatory && s < 50 };
      }
      if (v !== null && r !== null) {
        const dev = r === 0 ? Math.abs(v) : Math.abs(v - r) / Math.abs(r);
        if (dev <= 0.005) return { auto: 100, failed: false };
        if (dev <= 0.05) return { auto: 60, failed: false, note: "Within 5% of required" };
        return { auto: 0, failed: spec.mandatory, note: `Does not match ${req}` };
      }
      if (offered.toLowerCase() === req.toLowerCase()) return { auto: 100, failed: false };
      const s = compliance === "comply" ? 80 : compliance === "deviate" ? 40 : 0;
      return { auto: s, failed: spec.mandatory && s < 50, note: s ? "Equivalent offered" : `Does not match ${req}` };
    }
    case "compliance":
    default: {
      const s = complianceScore(compliance, !!offered);
      return { auto: s, failed: spec.mandatory && s === 0, note: compliance === "deviate" ? "Deviation declared" : undefined };
    }
  }
}
function relHigh(v: number, peers: number[]) {
  const best = Math.max(...peers.filter((x) => Number.isFinite(x)), v);
  return best <= 0 ? 100 : clamp((100 * v) / best);
}
function relLow(v: number, peers: number[]) {
  const pos = peers.filter((x) => Number.isFinite(x) && x > 0);
  const best = Math.min(...pos, v > 0 ? v : Infinity);
  if (v <= 0) return 100;
  return clamp((100 * best) / v);
}

/** Score one term response (0..100) */
export function scoreTerm(
  term: TermItem,
  resp: { response?: string | null; value?: string | null } | undefined
): { auto: number; failed: boolean; note?: string; short: boolean } {
  if (!resp || (!resp.response && !resp.value)) return { auto: 0, failed: term.mandatory, note: "No response", short: true };
  if (term.response_type === "accept") {
    if (resp.response === "accept") return { auto: 100, failed: false, short: false };
    if (resp.response === "deviate") return { auto: 50, failed: false, note: "Deviation", short: true };
    return { auto: 0, failed: term.mandatory, note: "Not accepted", short: true };
  }
  const v = toNum(resp.value);
  const e = toNum(term.expected_value);
  if (resp.response === "reject") return { auto: 0, failed: term.mandatory, note: "Not accepted", short: true };
  if (v === null) {
    const s = resp.response === "accept" ? 100 : resp.response === "deviate" ? 50 : 0;
    return { auto: s, failed: term.mandatory && s === 0, short: s < 100 };
  }
  if (e === null) return { auto: 100, failed: false, short: false };
  if (term.response_type === "numeric_higher") {
    if (v >= e) return { auto: 100, failed: false, short: false };
    const s = e <= 0 ? 0 : clamp((100 * v) / e);
    return { auto: s, failed: false, note: `Offered ${v} vs expected ${e}`, short: true };
  }
  // numeric_lower
  if (v <= e) return { auto: 100, failed: false, short: false };
  const s = e <= 0 ? 50 : clamp((100 * e) / v);
  return { auto: s, failed: false, note: `Offered ${v} vs expected ${e}`, short: true };
}

function normalizeMain(m: Record<Pillar, number>) {
  const t = Math.max(0, m.technical) + Math.max(0, m.cost) + Math.max(0, m.terms);
  if (t <= 0) return { technical: 1 / 3, cost: 1 / 3, terms: 1 / 3 };
  return { technical: Math.max(0, m.technical) / t, cost: Math.max(0, m.cost) / t, terms: Math.max(0, m.terms) / t };
}

function weightedScore(r: VendorResult, w: Record<Pillar, number>) {
  const n = normalizeMain(w);
  return n.technical * r.technical + n.cost * r.cost + n.terms * r.terms;
}

function topsisScores(pool: VendorResult[], w: Record<Pillar, number>): Map<number, number> {
  const out = new Map<number, number>();
  if (pool.length === 0) return out;
  if (pool.length === 1) {
    out.set(pool[0].quotationId, 100);
    return out;
  }
  const n = normalizeMain(w);
  const cols: { key: (r: VendorResult) => number; benefit: boolean; w: number }[] = [
    { key: (r) => r.technical, benefit: true, w: n.technical },
    { key: (r) => r.evaluatedTotal, benefit: false, w: n.cost },
    { key: (r) => r.terms, benefit: true, w: n.terms },
  ];
  const v = pool.map(() => [0, 0, 0]);
  cols.forEach((c, j) => {
    const denom = Math.sqrt(pool.reduce((s, r) => s + c.key(r) ** 2, 0)) || 1;
    pool.forEach((r, i) => (v[i][j] = (c.key(r) / denom) * c.w));
  });
  const best = cols.map((c, j) => (c.benefit ? Math.max(...v.map((x) => x[j])) : Math.min(...v.map((x) => x[j]))));
  const worst = cols.map((c, j) => (c.benefit ? Math.min(...v.map((x) => x[j])) : Math.max(...v.map((x) => x[j]))));
  pool.forEach((r, i) => {
    const dp = Math.sqrt(v[i].reduce((s, x, j) => s + (x - best[j]) ** 2, 0));
    const dm = Math.sqrt(v[i].reduce((s, x, j) => s + (x - worst[j]) ** 2, 0));
    out.set(r.quotationId, dp + dm === 0 ? 100 : (100 * dm) / (dp + dm));
  });
  return out;
}

function methodScores(pool: VendorResult[], w: Record<Pillar, number>, method: Method): Map<number, number> {
  if (method === "topsis") return topsisScores(pool, w);
  const out = new Map<number, number>();
  if (method === "l1") {
    const min = Math.min(...pool.map((r) => r.evaluatedTotal).filter((x) => x > 0));
    pool.forEach((r) => out.set(r.quotationId, r.evaluatedTotal > 0 && Number.isFinite(min) ? (100 * min) / r.evaluatedTotal : 100));
    return out;
  }
  pool.forEach((r) => out.set(r.quotationId, weightedScore(r, w)));
  return out;
}

const BREAKER_LABEL: Record<string, string> = {
  technical: "higher Technical score",
  cost: "lower evaluated cost",
  terms: "better Terms & Conditions score",
  performance: "better past quality performance",
  delivery: "shorter delivery period",
};
function breakerCompare(key: string, a: VendorResult, b: VendorResult): number {
  // negative → a ahead
  const tol = 0.5;
  switch (key) {
    case "technical":
      return Math.abs(a.technical - b.technical) > tol ? b.technical - a.technical : 0;
    case "terms":
      return Math.abs(a.terms - b.terms) > tol ? b.terms - a.terms : 0;
    case "cost": {
      const d = a.evaluatedTotal - b.evaluatedTotal;
      return Math.abs(d) > 0.001 * Math.max(a.evaluatedTotal, b.evaluatedTotal, 1) ? d : 0;
    }
    case "performance": {
      const pa = a.performanceScore ?? -1;
      const pb = b.performanceScore ?? -1;
      return Math.abs(pa - pb) > tol ? pb - pa : 0;
    }
    case "delivery": {
      const da = a.deliveryWeeks ?? Infinity;
      const db = b.deliveryWeeks ?? Infinity;
      return da === db ? 0 : da - db;
    }
  }
  return 0;
}

function rankPool(pool: VendorResult[], scores: Map<number, number>) {
  return [...pool].sort((a, b) => (scores.get(b.quotationId) ?? 0) - (scores.get(a.quotationId) ?? 0));
}

/** Sort by score; vendors within the tie band of a group leader are re-ordered by the tie-breakers. */
function rankWithTies(pool: VendorResult[], scores: Map<number, number>, cfg: EvalConfig): { order: VendorResult[]; ties: TieInfo[] } {
  const sc = (r: VendorResult) => scores.get(r.quotationId) ?? 0;
  const sorted = [...pool].sort((a, b) => sc(b) - sc(a));
  const ties: TieInfo[] = [];
  const order: VendorResult[] = [];
  let i = 0;
  while (i < sorted.length) {
    const leader = sorted[i];
    const group = [leader];
    let j = i + 1;
    while (j < sorted.length && sc(leader) - sc(sorted[j]) <= cfg.tieThreshold) group.push(sorted[j++]);
    if (group.length > 1) {
      let decidedBy = "score (no tie-breaker separated them)";
      const ordered = [...group].sort((a, b) => {
        for (const key of cfg.tieBreakers) {
          const c = breakerCompare(key, a, b);
          if (c !== 0) return c;
        }
        return sc(b) - sc(a);
      });
      for (const key of cfg.tieBreakers) {
        if (breakerCompare(key, ordered[0], ordered[1]) !== 0) {
          decidedBy = BREAKER_LABEL[key] ?? key;
          break;
        }
      }
      const spread = round(sc(group[0]) - sc(group[group.length - 1]));
      ties.push({
        vendorIds: ordered.map((g) => g.vendorId),
        names: ordered.map((g) => g.vendorName),
        spread,
        resolvedBy: decidedBy,
        explanation: `${ordered.map((g) => `${g.vendorName} (${sc(g).toFixed(2)})`).join(", ")} are within the tie band of ${cfg.tieThreshold} points (spread ${spread}). Order decided by ${decidedBy}.`,
      });
      order.push(...ordered);
    } else order.push(leader);
    i = j;
  }
  return { order, ties };
}

export function evaluate(cfg: EvalConfig, specs: SpecItem[], heads: CostHead[], terms: TermItem[], quotes: QuoteInput[]): EvalResult {
  const reqCerts = cfg.requiredCerts.map((c) => c.toLowerCase().trim()).filter(Boolean);

  // ---------- Technical & terms per quote ----------
  const partial = quotes.map((qt) => {
    const disq: string[] = [];
    const flags: string[] = [];
    const specLines: ItemScore[] = specs.map((s) => {
      const peers = quotes.map((o) => toNum(o.specs[s.id]?.offered_value)).filter((x): x is number => x !== null);
      const resp = qt.specs[s.id];
      const r = scoreSpec(s, resp, peers);
      const ov = resp?.eval_score;
      const overridden = ov !== null && ov !== undefined && Number.isFinite(Number(ov));
      const final = overridden ? clamp(Number(ov)) : r.auto;
      const failed = r.failed && !(overridden && final >= 50);
      if (failed) disq.push(`Mandatory spec not met: ${s.name}${r.note ? ` (${r.note})` : ""}`);
      if (resp?.compliance === "deviate") flags.push(`Technical deviation: ${s.name}`);
      return { id: s.id, name: s.name, weight: s.weight, auto: round(r.auto), final: round(final), overridden, offered: resp?.offered_value ?? null, required: s.required_value ?? null, note: r.note, failed };
    });
    const specScore = specLines.length ? wavg(specLines.map((l) => ({ w: l.weight, v: l.final }))) : 100;

    let qualificationScore: number | null = null;
    if (reqCerts.length) {
      const held = qt.certifications.map((c) => c.toLowerCase());
      const missing = cfg.requiredCerts.filter((c) => !held.some((h) => h.includes(c.toLowerCase()) || c.toLowerCase().includes(h)));
      qualificationScore = (100 * (reqCerts.length - missing.length)) / reqCerts.length;
      if (missing.length) flags.push(`Missing certification(s): ${missing.join(", ")}`);
    }
    const performanceScore = qt.performance;
    const subs: { w: number; v: number }[] = [{ w: cfg.techSub.specs, v: specScore }];
    if (qualificationScore !== null) subs.push({ w: cfg.techSub.qualification, v: qualificationScore });
    if (performanceScore !== null) subs.push({ w: cfg.techSub.performance, v: performanceScore });
    const technical = wavg(subs);

    let loadingPct = 0;
    const termLines: ItemScore[] = terms.map((t) => {
      const resp = qt.terms[t.id];
      const r = scoreTerm(t, resp);
      const ov = resp?.eval_score;
      const overridden = ov !== null && ov !== undefined && Number.isFinite(Number(ov));
      const final = overridden ? clamp(Number(ov)) : r.auto;
      const failed = r.failed && !(overridden && final >= 50);
      if (failed) disq.push(`Mandatory term not accepted: ${t.title}`);
      if (r.short && t.loading_percent > 0 && final < 100) loadingPct += Number(t.loading_percent) || 0;
      if (resp?.response === "deviate" && t.category === "legal") flags.push(`Legal deviation: ${t.title}`);
      return { id: t.id, name: t.title, weight: t.weight, auto: round(r.auto), final: round(final), overridden, offered: resp?.value || resp?.response || null, required: t.expected_value ?? null, note: r.note, failed };
    });
    const termsScore = termLines.length ? wavg(termLines.map((l) => ({ w: l.weight, v: l.final }))) : 100;
    const termsByCategory: Record<string, number> = {};
    const cats = Array.from(new Set(terms.map((t) => t.category)));
    for (const c of cats) {
      const lines = termLines.filter((l, i) => terms[i].category === c);
      termsByCategory[c] = round(wavg(lines.map((l) => ({ w: l.weight, v: l.final }))));
    }

    if (qt.validity_expired) flags.push("Quotation validity has expired");
    if (technical < cfg.techThreshold) disq.push(`Technical score ${round(technical, 1)} is below the cut-off of ${cfg.techThreshold}`);
    if (cfg.excludeExpired && qt.validity_expired) disq.push("Quotation validity expired");

    return { qt, disq, flags, specLines, specScore, qualificationScore, performanceScore, technical, termLines, termsScore, termsByCategory, loadingPct };
  });

  const qualifiedIdx = partial.map((p, i) => (cfg.strictMandatory ? p.disq.length === 0 : !p.disq.some((d) => d.startsWith("Technical score") || d.startsWith("Quotation validity"))) ? i : -1).filter((i) => i >= 0);
  const poolIdx = qualifiedIdx.length ? qualifiedIdx : partial.map((_, i) => i);

  // ---------- Cost ----------
  const headMax = new Map<number, number>();
  for (const h of heads) {
    const vals = poolIdx.map((i) => partial[i].qt.costs[h.id]).filter((x): x is number => x !== null && x !== undefined && Number.isFinite(Number(x))).map(Number);
    headMax.set(h.id, vals.length ? Math.max(...vals) : 0);
  }
  const costInfo = partial.map((p) => {
    const loadedHeads: string[] = [];
    const lines = heads.map((h) => {
      const raw = p.qt.costs[h.id];
      const has = raw !== null && raw !== undefined && Number.isFinite(Number(raw));
      const amount = has ? Number(raw) : null;
      if (!has) loadedHeads.push(h.name);
      const base = has ? Number(raw) : headMax.get(h.id) ?? 0;
      return { id: h.id, name: h.name, weight: h.weight, amount, loaded: !has, evaluated: base * (1 + p.loadingPct / 100), score: 0 };
    });
    const quotedTotal = lines.reduce((s, l) => s + (l.amount ?? 0), 0);
    const evaluatedTotal = lines.reduce((s, l) => s + l.evaluated, 0);
    return { lines, loadedHeads, quotedTotal, evaluatedTotal };
  });
  for (const h of heads) {
    const pos = poolIdx.map((i) => costInfo[i].lines.find((l) => l.id === h.id)!.evaluated).filter((x) => x > 0);
    const min = pos.length ? Math.min(...pos) : 0;
    costInfo.forEach((c) => {
      const l = c.lines.find((x) => x.id === h.id)!;
      l.score = l.evaluated <= 0 ? 100 : min <= 0 ? 100 : clamp((100 * min) / l.evaluated);
      l.score = round(l.score);
    });
  }
  const minTotal = Math.min(...poolIdx.map((i) => costInfo[i].evaluatedTotal).filter((x) => x > 0));
  const share = clamp(cfg.costTotalShare) / 100;

  let results: VendorResult[] = partial.map((p, i) => {
    const c = costInfo[i];
    const costHeadScore = heads.length ? wavg(c.lines.map((l) => ({ w: l.weight, v: l.score }))) : 100;
    const costTotalScore = c.evaluatedTotal > 0 && Number.isFinite(minTotal) ? clamp((100 * minTotal) / c.evaluatedTotal) : 100;
    const cost = (1 - share) * costHeadScore + share * costTotalScore;
    const flags = [...p.flags];
    if (c.loadedHeads.length) flags.push(`Price loaded for unquoted head(s): ${c.loadedHeads.join(", ")}`);
    if (p.loadingPct > 0) flags.push(`Commercial loading of ${round(p.loadingPct, 2)}% applied for term deviations`);
    const qualified = poolIdx.includes(i) && qualifiedIdx.length > 0;
    return {
      quotationId: p.qt.id,
      vendorId: p.qt.vendor_id,
      vendorName: p.qt.vendor_name,
      technical: round(p.technical),
      specScore: round(p.specScore),
      qualificationScore: p.qualificationScore === null ? null : round(p.qualificationScore),
      performanceScore: p.performanceScore === null ? null : round(p.performanceScore),
      cost: round(cost),
      costHeadScore: round(costHeadScore),
      costTotalScore: round(costTotalScore),
      terms: round(p.termsScore),
      termsByCategory: p.termsByCategory,
      quotedTotal: round(c.quotedTotal),
      evaluatedTotal: round(c.evaluatedTotal),
      loadingPct: round(p.loadingPct),
      loadedHeads: c.loadedHeads,
      weighted: 0,
      topsis: 0,
      l1: 0,
      score: 0,
      rank: null,
      qualified,
      disqualReasons: p.disq,
      flags,
      specs: p.specLines,
      costs: c.lines.map((l) => ({ ...l, evaluated: round(l.evaluated) })),
      terms_: p.termLines,
      deliveryWeeks: p.qt.delivery_weeks ?? null,
    };
  });

  const pool = results.filter((r) => r.qualified);
  const ws = methodScores(pool, cfg.main, "weighted");
  const ts = methodScores(pool, cfg.main, "topsis");
  const ls = methodScores(pool, cfg.main, "l1");
  for (const r of results) {
    r.weighted = round(r.qualified ? ws.get(r.quotationId) ?? 0 : weightedScore(r, cfg.main));
    r.topsis = round(ts.get(r.quotationId) ?? 0);
    r.l1 = round(ls.get(r.quotationId) ?? 0);
    r.score = cfg.method === "topsis" ? r.topsis : cfg.method === "l1" ? r.l1 : r.weighted;
  }

  // ---------- Ranking with tie handling ----------
  const { order: finalOrder, ties } = rankWithTies(pool, new Map(pool.map((r) => [r.quotationId, r.score])), cfg);
  finalOrder.forEach((r, idx) => (r.rank = idx + 1));
  const disq = results.filter((r) => !r.qualified).sort((a, b) => b.weighted - a.weighted);
  results = [...finalOrder, ...disq];
  const winner = finalOrder[0] ?? null;

  // ---------- Method comparison ----------
  const rankOf = (m: Map<number, number>) => {
    const arr = rankPool(pool, m).map((r) => r.quotationId);
    return (id: number) => (arr.includes(id) ? arr.indexOf(id) + 1 : null);
  };
  const rw = rankOf(ws), rt = rankOf(ts), rl = rankOf(ls);
  const methodRanks = results.map((r) => ({ quotationId: r.quotationId, vendorName: r.vendorName, weighted: rw(r.quotationId), topsis: rt(r.quotationId), l1: rl(r.quotationId) }));

  // ---------- Pareto (non-dominated on technical, evaluated cost, terms) ----------
  const pareto = pool
    .filter((a) => !pool.some((b) => b !== a && b.technical >= a.technical && b.terms >= a.terms && b.evaluatedTotal <= a.evaluatedTotal && (b.technical > a.technical || b.terms > a.terms || b.evaluatedTotal < a.evaluatedTotal)))
    .map((r) => r.quotationId);

  // ---------- Sensitivity ----------
  const pillars: Pillar[] = ["technical", "cost", "terms"];
  const sensMethod: Method = cfg.method === "l1" ? "weighted" : cfg.method;
  const vary = (p: Pillar, w: number): Record<Pillar, number> => {
    const others = pillars.filter((x) => x !== p);
    const base = others.reduce((s, o) => s + Math.max(0, cfg.main[o]), 0);
    const res = { [p]: w } as Record<Pillar, number>;
    others.forEach((o) => (res[o] = base > 0 ? ((100 - w) * Math.max(0, cfg.main[o])) / base : (100 - w) / others.length));
    return res;
  };
  const sensitivity = {} as Record<Pillar, SensitivityPoint[]>;
  const stability = {} as EvalResult["stability"];
  const crossovers: EvalResult["crossovers"] = [];
  const totalMain = pillars.reduce((s, p) => s + Math.max(0, cfg.main[p]), 0) || 1;
  for (const p of pillars) {
    const series: SensitivityPoint[] = [];
    for (let w = 0; w <= 100; w += 5) {
      const sc = methodScores(pool, vary(p, w), sensMethod);
      const pt: SensitivityPoint = { weight: w };
      pool.forEach((r) => (pt[r.vendorName] = round(sc.get(r.quotationId) ?? 0, 1)));
      series.push(pt);
    }
    sensitivity[p] = series;
    if (winner && pool.length > 1) {
      const current = (100 * Math.max(0, cfg.main[p])) / totalMain;
      const leaderAt = (w: number) => rankWithTies(pool, methodScores(pool, vary(p, w), sensMethod), cfg).order[0];
      let from = Math.round(current), to = Math.round(current);
      while (from > 0 && leaderAt(from - 1).quotationId === winner.quotationId) from--;
      while (to < 100 && leaderAt(to + 1).quotationId === winner.quotationId) to++;
      stability[p] = { from, to, current: round(current, 1) };
      if (to < 100) crossovers.push({ pillar: p, atWeight: to + 1, newLeader: leaderAt(to + 1).vendorName });
      if (from > 0) crossovers.push({ pillar: p, atWeight: from - 1, newLeader: leaderAt(from - 1).vendorName });
    } else stability[p] = null;
  }

  // ---------- Recommendation ----------
  const rec: string[] = [];
  const label: Record<Pillar, string> = { technical: "Technical", cost: "Cost", terms: "Terms & Conditions" };
  if (!quotes.length) rec.push("No submitted quotations yet.");
  else if (!winner) rec.push("No vendor is fully qualified. Review disqualification reasons, override scores where justified, or relax the technical cut-off.");
  else {
    const methodName = cfg.method === "topsis" ? "TOPSIS" : cfg.method === "l1" ? "L1 (lowest evaluated cost)" : "weighted-sum (QCBS)";
    rec.push(`Recommended: ${winner.vendorName} – rank 1 by ${methodName} with ${winner.score.toFixed(2)} points (Technical ${winner.technical.toFixed(1)}, Cost ${winner.cost.toFixed(1)}, T&C ${winner.terms.toFixed(1)}).`);
    const second = finalOrder[1];
    if (second) {
      const lead = pillars.map((p) => ({ p, d: winner[p] - second[p] }));
      const pro = lead.filter((x) => x.d > 0.5).map((x) => `${label[x.p]} (+${x.d.toFixed(1)})`);
      const con = lead.filter((x) => x.d < -0.5).map((x) => `${label[x.p]} (${x.d.toFixed(1)})`);
      const margin = winner.score - second.score;
      rec.push(
        margin >= 0
          ? `Margin over ${second.vendorName}: ${margin.toFixed(2)} points. ${winner.vendorName} leads on ${pro.join(", ") || "no pillar individually"}${con.length ? ` and trails on ${con.join(", ")}` : ""}.`
          : `${second.vendorName} scores ${(-margin).toFixed(2)} points higher, which is inside the ${cfg.tieThreshold}-point tie band, so the tie-breaker order decides. ${winner.vendorName} leads on ${pro.join(", ") || "no pillar individually"}${con.length ? ` and trails on ${con.join(", ")}` : ""}.`
      );
      const bothWeak = pillars.filter((p) => pool.some((o) => o !== winner && o !== second && o[p] > Math.max(winner[p], second[p]) + 0.5));
      if (bothWeak.length) rec.push(`Both top vendors are outperformed on ${bothWeak.map((p) => label[p]).join(", ")} by another bidder – consider negotiating those aspects before award.`);
    }
    const winnerTie = ties.find((t) => t.vendorIds.includes(winner.vendorId));
    if (winnerTie) rec.push(`Close contest: ${winnerTie.explanation}`);
    const fragile = crossovers.filter((c) => Math.abs(c.atWeight - (stability[c.pillar]?.current ?? 0)) <= 10);
    if (fragile.length) rec.push(`Sensitivity: the leader changes if ${fragile.map((c) => `${label[c.pillar]} weight ${c.atWeight > (stability[c.pillar]?.current ?? 0) ? "rises" : "falls"} to ${c.atWeight}% (→ ${c.newLeader})`).join("; ")}. Treat the decision as weight-sensitive and confirm the weights with stakeholders.`);
    else if (pool.length > 1) rec.push("Sensitivity: the leader stays first for any ±10-point change in each pillar weight – the decision is robust.");
    if (!pareto.includes(winner.quotationId)) rec.push("Note: the leader is dominated by another bid on all three pillars – check overrides.");
    const others = pareto.filter((id) => id !== winner.quotationId).map((id) => results.find((r) => r.quotationId === id)!.vendorName);
    if (others.length) rec.push(`Efficient alternatives (not dominated on any pillar): ${others.join(", ")}.`);
    if (winner.flags.length) rec.push(`Points to close before award: ${winner.flags.join("; ")}.`);
    const ranksDiffer = methodRanks.find((m) => m.quotationId === winner.quotationId);
    if (ranksDiffer && (ranksDiffer.topsis !== 1 || ranksDiffer.weighted !== 1)) rec.push(`Cross-check: rank under Weighted = ${ranksDiffer.weighted ?? "–"}, TOPSIS = ${ranksDiffer.topsis ?? "–"}, L1 = ${ranksDiffer.l1 ?? "–"}.`);
  }

  return { results, winner, ties, pareto, sensitivity, stability, crossovers, methodRanks, recommendation: rec, config: cfg };
}
