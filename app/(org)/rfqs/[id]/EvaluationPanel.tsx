"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { Award, AlertTriangle, Scale, SlidersHorizontal, Trophy, GitCompare } from "lucide-react";
import type { EvalResult, VendorResult, Pillar } from "@/lib/scoring";
import { api, useAction, Alert, Field } from "@/components/client";
import WeightEditor from "@/components/WeightEditor";
import { BarsChart, RadarCompare, TradeoffScatter, LinesChart } from "@/components/charts";
import { money } from "@/lib/format";

const PILLAR_LABEL: Record<Pillar, string> = { technical: "Technical", cost: "P2P cost", terms: "Terms & conditions" };
const tone = (v: number) => (v >= 80 ? "text-emerald-700" : v >= 60 ? "text-sky-700" : v >= 40 ? "text-amber-700" : "text-rose-700");

export default function EvaluationPanel({ result, rfq, canEvaluate, locked }: { result: EvalResult; rfq: any; canEvaluate: boolean; locked: boolean }) {
  const cfg = result.config;
  const [showSettings, setShowSettings] = useState(false);
  const [sheetVendor, setSheetVendor] = useState<number | null>(result.results[0]?.quotationId ?? null);
  const qualified = result.results.filter((r) => r.qualified);
  const disq = result.results.filter((r) => !r.qualified);
  const cur = rfq.currency;

  const wsum = cfg.main.technical + cfg.main.cost + cfg.main.terms || 1;
  const contrib = qualified.map((r) => ({
    name: r.vendorName,
    Technical: +((r.technical * cfg.main.technical) / wsum).toFixed(2),
    "P2P cost": +((r.cost * cfg.main.cost) / wsum).toFixed(2),
    "Terms & conditions": +((r.terms * cfg.main.terms) / wsum).toFixed(2),
  }));
  const radarSeries = result.results.slice(0, 6).map((r) => r.vendorName);
  const termCats = Array.from(new Set(result.results.flatMap((r) => Object.keys(r.termsByCategory))));
  const radarAxes: { axis: string; get: (r: VendorResult) => number | null }[] = [
    { axis: "Spec compliance", get: (r) => r.specScore },
    { axis: "Certifications", get: (r) => r.qualificationScore },
    { axis: "Past quality", get: (r) => r.performanceScore },
    { axis: "Cost (head-wise)", get: (r) => r.costHeadScore },
    { axis: "Cost (total)", get: (r) => r.costTotalScore },
    ...termCats.map((c) => ({ axis: `T&C ${c}`, get: (r: VendorResult) => r.termsByCategory[c] ?? null })),
  ];
  const radarData = radarAxes
    .filter((a) => result.results.some((r) => a.get(r) !== null))
    .map((a) => {
      const row: any = { axis: a.axis };
      result.results.slice(0, 6).forEach((r) => (row[r.vendorName] = a.get(r) ?? 0));
      return row;
    });
  const scatter = qualified.map((r) => ({ name: r.vendorName, cost: r.evaluatedTotal, technical: r.technical, terms: r.terms, pareto: result.pareto.includes(r.quotationId), winner: r.rank === 1 }));
  const sheet = result.results.find((r) => r.quotationId === sheetVendor);

  return (
    <div className="space-y-4">
      {/* Recommendation */}
      <div className={clsx("rounded-xl border p-4", result.winner ? "border-brand-200 bg-brand-50" : "border-amber-200 bg-amber-50")}>
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink">
          <Trophy className="h-4 w-4 text-brand-700" /> Decision support
        </div>
        <ul className="space-y-1.5 text-sm text-slate-700">
          {result.recommendation.map((r, i) => (
            <li key={i} className={clsx(i === 0 && "font-medium text-ink")}>{r}</li>
          ))}
        </ul>
      </div>

      {/* Settings */}
      <div className="card">
        <button type="button" onClick={() => setShowSettings(!showSettings)} className="flex w-full items-center justify-between px-4 py-3 text-left">
          <span className="flex items-center gap-2 text-sm font-semibold text-ink"><SlidersHorizontal className="h-4 w-4" /> Evaluation settings</span>
          <span className="text-xs text-slate-500">
            {cfg.method === "weighted" ? "Weighted sum" : cfg.method === "topsis" ? "TOPSIS" : "L1"} · T {Math.round((100 * cfg.main.technical) / wsum)}% / C {Math.round((100 * cfg.main.cost) / wsum)}% / T&C {Math.round((100 * cfg.main.terms) / wsum)}% · cut-off {cfg.techThreshold} · tie band {cfg.tieThreshold}
          </span>
        </button>
        {showSettings && <SettingsForm rfq={rfq} cfg={cfg} disabled={!canEvaluate || locked} />}
      </div>

      {/* Ranking table */}
      <div className="card">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink"><Award className="h-4 w-4" /> Ranking</h2>
          <span className="text-xs text-slate-500">{qualified.length} qualified · {disq.length} disqualified</span>
        </div>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead>
              <tr>
                <th>Rank</th><th>Vendor</th><th className="text-right">Technical</th><th className="text-right">P2P cost</th><th className="text-right">T&C</th>
                <th className="text-right">Final ({cfg.method === "weighted" ? "Weighted" : cfg.method === "topsis" ? "TOPSIS" : "L1"})</th>
                <th className="text-right">Quoted</th><th className="text-right">Evaluated cost</th><th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {result.results.map((r) => (
                <tr key={r.quotationId} className={clsx(!r.qualified && "opacity-60")}>
                  <td>
                    {r.rank ? (
                      <span className={clsx("inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold", r.rank === 1 ? "bg-amber-400 text-white" : r.rank === 2 ? "bg-slate-300 text-slate-800" : r.rank === 3 ? "bg-orange-300 text-white" : "bg-slate-100 text-slate-600")}>{r.rank}</span>
                    ) : (
                      <span className="chip bg-rose-100 text-rose-700">DQ</span>
                    )}
                  </td>
                  <td className="font-medium text-ink">
                    {r.vendorName}
                    {result.pareto.includes(r.quotationId) && <span className="ml-1 chip bg-brand-100 text-brand-800" title="Not dominated on all three pillars by any other bid">efficient</span>}
                  </td>
                  <td className={clsx("text-right tabular-nums", tone(r.technical))}>{r.technical.toFixed(1)}</td>
                  <td className={clsx("text-right tabular-nums", tone(r.cost))}>{r.cost.toFixed(1)}</td>
                  <td className={clsx("text-right tabular-nums", tone(r.terms))}>{r.terms.toFixed(1)}</td>
                  <td className="text-right text-base font-semibold tabular-nums text-ink">{r.qualified ? r.score.toFixed(2) : "—"}</td>
                  <td className="text-right text-xs tabular-nums">{money(r.quotedTotal, cur)}</td>
                  <td className="text-right text-xs tabular-nums">{money(r.evaluatedTotal, cur)}{r.loadingPct > 0 && <div className="text-amber-700">+{r.loadingPct}% loading</div>}</td>
                  <td className="max-w-xs text-xs">
                    {[...r.disqualReasons.map((d) => ({ d, red: true })), ...r.flags.map((d) => ({ d, red: false }))].slice(0, 3).map((x, i) => <div key={i} className={x.red ? "text-rose-700" : "text-amber-700"}>• {x.d}</div>)}
                    {r.disqualReasons.length + r.flags.length > 3 && (
                      <details className="text-slate-500"><summary className="cursor-pointer">+{r.disqualReasons.length + r.flags.length - 3} more</summary>
                        {[...r.disqualReasons.map((d) => ({ d, red: true })), ...r.flags.map((d) => ({ d, red: false }))].slice(3).map((x, i) => <div key={i} className={x.red ? "text-rose-700" : "text-amber-700"}>• {x.d}</div>)}
                      </details>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-4">
          <div className="mb-2 text-sm font-semibold text-ink">Weighted contribution of each pillar</div>
          <BarsChart data={contrib} xKey="name" stacked bars={[{ key: "Technical", color: "#0d8a76" }, { key: "P2P cost", color: "#6366f1" }, { key: "Terms & conditions", color: "#f59e0b" }]} yDomain={[0, 100]} />
        </div>
        <div className="card p-4">
          <div className="mb-2 text-sm font-semibold text-ink">Score profile (0–100)</div>
          <RadarCompare data={radarData} series={radarSeries} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <div className="card p-4 lg:col-span-3">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-ink"><GitCompare className="h-4 w-4" /> Trade-off map: technical vs evaluated cost</div>
          <p className="mb-2 text-xs text-slate-500">Bubble size = T&C score. Green bids are “efficient”: no other bid is at least as good on all three pillars. Pick among them based on priorities.</p>
          <TradeoffScatter points={scatter} currency={cur} />
        </div>
        <div className="card space-y-3 p-4 lg:col-span-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink"><Scale className="h-4 w-4" /> Ties & method cross-check</div>
          {result.ties.length === 0 ? (
            <p className="text-sm text-slate-600">No ties: every ranked vendor is separated by more than {cfg.tieThreshold} points.</p>
          ) : (
            result.ties.map((t, i) => (
              <div key={i} className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
                <div className="font-medium">Tie: {t.names.join(" vs ")}</div>
                <div className="mt-1 text-xs">{t.explanation}</div>
              </div>
            ))
          )}
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>Vendor</th><th className="text-center">Weighted</th><th className="text-center">TOPSIS</th><th className="text-center">L1</th></tr></thead>
              <tbody>
                {result.methodRanks.filter((m) => m.weighted !== null).map((m) => (
                  <tr key={m.quotationId}>
                    <td className="text-xs">{m.vendorName}</td>
                    {[m.weighted, m.topsis, m.l1].map((v, i) => <td key={i} className={clsx("text-center tabular-nums", v === 1 && "font-semibold text-brand-700")}>{v ?? "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">When methods disagree, the decision depends on how much you value balanced performance (TOPSIS) versus price (L1).</p>
        </div>
      </div>

      {qualified.length > 1 && (
        <div className="card p-4">
          <div className="mb-1 text-sm font-semibold text-ink">Weight sensitivity</div>
          <p className="mb-3 text-xs text-slate-500">Each chart varies one pillar’s weight from 0 to 100% (others keep their ratio). Where lines cross, the leader changes.</p>
          <div className="grid gap-4 lg:grid-cols-3">
            {(["technical", "cost", "terms"] as Pillar[]).map((p) => {
              const st = result.stability[p];
              return (
                <div key={p}>
                  <div className="text-xs font-medium text-slate-700">{PILLAR_LABEL[p]} weight (%)</div>
                  <LinesChart height={200} data={result.sensitivity[p]} xKey="weight" lines={qualified.map((r) => ({ key: r.vendorName }))} yDomain={["auto", "auto"]} refX={st ? Math.round(st.current / 5) * 5 : undefined} />
                  {st && result.winner && <div className="text-xs text-slate-500">{result.winner.vendorName} stays first from {st.from}% to {st.to}% (now {st.current}%).</div>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Scoring sheet */}
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-ink">Scoring sheet & evaluator overrides</h2>
          <select className="input w-64" value={sheetVendor ?? ""} onChange={(e) => setSheetVendor(Number(e.target.value))}>
            {result.results.map((r) => <option key={r.quotationId} value={r.quotationId}>{r.vendorName}</option>)}
          </select>
        </div>
        {sheet && (
          <div className="space-y-4 p-4">
            <p className="text-xs text-slate-500">Auto scores come from the scoring rules. An evaluator may override any line (0–100) with a reason, e.g. an equivalent material accepted after clarification. Overrides are audited.</p>
            <SheetTable title="Technical specification" rows={sheet.specs} kind="spec" rfqId={rfq.id} quotationId={sheet.quotationId} disabled={!canEvaluate || locked} />
            <SheetTable title="Terms & conditions" rows={sheet.terms_} kind="term" rfqId={rfq.id} quotationId={sheet.quotationId} disabled={!canEvaluate || locked} />
            <div>
              <div className="mb-2 text-sm font-medium text-ink">P2P cost (evaluated)</div>
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Cost head</th><th className="text-right">Weight</th><th className="text-right">Quoted</th><th className="text-right">Evaluated</th><th className="text-right">Score</th></tr></thead>
                  <tbody>
                    {sheet.costs.map((c) => (
                      <tr key={c.id}>
                        <td>{c.name}{c.loaded && <span className="ml-1 chip bg-amber-100 text-amber-800">loaded</span>}</td>
                        <td className="text-right tabular-nums">{c.weight}</td>
                        <td className="text-right tabular-nums">{c.amount === null ? "not quoted" : money(c.amount, cur)}</td>
                        <td className="text-right tabular-nums">{money(c.evaluated, cur)}</td>
                        <td className={clsx("text-right tabular-nums", tone(c.score))}>{c.score.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 text-xs text-slate-500">Cost score = {100 - cfg.costTotalShare}% head-wise ({sheet.costHeadScore.toFixed(1)}) + {cfg.costTotalShare}% total-price ({sheet.costTotalScore.toFixed(1)}) = {sheet.cost.toFixed(1)}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SheetTable({ title, rows, kind, rfqId, quotationId, disabled }: { title: string; rows: any[]; kind: "spec" | "term"; rfqId: number; quotationId: number; disabled: boolean }) {
  return (
    <div>
      <div className="mb-2 text-sm font-medium text-ink">{title}</div>
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Item</th><th>Required</th><th>Offered</th><th className="text-right">Wt</th><th className="text-right">Auto</th><th>Override</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="min-w-48">{r.name}{r.failed && <span className="ml-1 chip bg-rose-100 text-rose-700">fails mandatory</span>}{r.note && <div className="text-xs text-slate-500">{r.note}</div>}</td>
                <td className="text-xs">{r.required ?? "—"}</td>
                <td className="text-xs">{r.offered ?? "—"}</td>
                <td className="text-right tabular-nums">{r.weight}</td>
                <td className={clsx("text-right tabular-nums", tone(r.auto))}>{r.auto.toFixed(0)}</td>
                <td><OverrideCell rfqId={rfqId} quotationId={quotationId} kind={kind} itemId={r.id} value={r.overridden ? r.final : null} disabled={disabled} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OverrideCell({ rfqId, quotationId, kind, itemId, value, disabled }: { rfqId: number; quotationId: number; kind: string; itemId: number; value: number | null; disabled: boolean }) {
  const [v, setV] = useState<string>(value === null ? "" : String(value));
  const [comment, setComment] = useState("");
  const { busy, error, run } = useAction();
  const changed = (v === "" ? null : Number(v)) !== value;
  return (
    <div className="flex min-w-52 items-center gap-1">
      <input className="input-sm w-16" type="number" min={0} max={100} placeholder="auto" value={v} disabled={disabled} onChange={(e) => setV(e.target.value)} />
      {changed && (
        <>
          <input className="input-sm w-28" placeholder="reason" value={comment} onChange={(e) => setComment(e.target.value)} />
          <button className="btn-primary btn-sm" disabled={busy} onClick={() => run(() => api(`/api/rfqs/${rfqId}/scores`, "POST", { quotation_id: quotationId, kind, item_id: itemId, score: v === "" ? null : Number(v), comment }))}>Save</button>
        </>
      )}
      {error && <span className="text-xs text-rose-600" title={error}>!</span>}
    </div>
  );
}

function SettingsForm({ rfq, cfg, disabled }: { rfq: any; cfg: EvalResult["config"]; disabled: boolean }) {
  const [main, setMain] = useState([cfg.main.technical, cfg.main.cost, cfg.main.terms]);
  const [sub, setSub] = useState([cfg.techSub.specs, cfg.techSub.qualification, cfg.techSub.performance]);
  const [s, setS] = useState({ method: cfg.method, tech_threshold: cfg.techThreshold, tie_threshold: cfg.tieThreshold, costTotalShare: cfg.costTotalShare, strict_mandatory: cfg.strictMandatory, exclude_expired: cfg.excludeExpired });
  const { busy, error, message, run } = useAction();
  const save = () =>
    run(
      () =>
        api(`/api/rfqs/${rfq.id}`, "PATCH", {
          action: "evaluation_settings",
          weights: { main: { technical: main[0], cost: main[1], terms: main[2] }, techSub: { specs: sub[0], qualification: sub[1], performance: sub[2] }, costTotalShare: s.costTotalShare },
          method: s.method,
          tech_threshold: s.tech_threshold,
          tie_threshold: s.tie_threshold,
          tie_breakers: cfg.tieBreakers,
          strict_mandatory: s.strict_mandatory,
          exclude_expired: s.exclude_expired,
        }),
      { success: "Recalculated" }
    );
  return (
    <div className="space-y-4 border-t border-slate-100 p-4">
      {disabled && <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs text-slate-600"><AlertTriangle className="h-3.5 w-3.5" /> Settings are read-only (awarded or no permission).</div>}
      <WeightEditor compact title="Pillar weights" items={["Technical", "P2P cost", "Terms & conditions"]} weights={main} onChange={setMain} />
      <WeightEditor compact title="Technical sub-weights" items={["Spec compliance", "Certifications", "Past quality"]} weights={sub} onChange={setSub} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Method">
          <select className="input" value={s.method} onChange={(e) => setS({ ...s, method: e.target.value as any })}>
            <option value="weighted">Weighted sum (QCBS)</option>
            <option value="topsis">TOPSIS</option>
            <option value="l1">L1 lowest evaluated cost</option>
          </select>
        </Field>
        <Field label="Technical cut-off"><input className="input" type="number" value={s.tech_threshold} onChange={(e) => setS({ ...s, tech_threshold: Number(e.target.value) })} /></Field>
        <Field label="Tie band (points)"><input className="input" type="number" step="0.1" value={s.tie_threshold} onChange={(e) => setS({ ...s, tie_threshold: Number(e.target.value) })} /></Field>
        <Field label={`Total-price share of cost score: ${s.costTotalShare}%`}><input type="range" min={0} max={100} className="w-full accent-brand-600" value={s.costTotalShare} onChange={(e) => setS({ ...s, costTotalShare: Number(e.target.value) })} /></Field>
      </div>
      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-600" checked={s.strict_mandatory} onChange={(e) => setS({ ...s, strict_mandatory: e.target.checked })} /> Disqualify on mandatory failure</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-600" checked={s.exclude_expired} onChange={(e) => setS({ ...s, exclude_expired: e.target.checked })} /> Exclude expired validity</label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={busy || disabled} onClick={save}>Apply & recalculate</button>
        <Alert error={error} message={message} />
      </div>
    </div>
  );
}
