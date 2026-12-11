"use client";
import { useMemo, useState } from "react";
import clsx from "clsx";
import { ahp, matrixFromJudgements, toPercent, SAATY_LABELS } from "@/lib/ahp";

/**
 * Edit a set of weights directly, or derive them with AHP pairwise comparisons.
 * weights are relative numbers; the editor shows their % share.
 */
export default function WeightEditor({
  items,
  weights,
  onChange,
  title,
  compact,
}: {
  items: string[];
  weights: number[];
  onChange: (w: number[]) => void;
  title?: string;
  compact?: boolean;
}) {
  const [mode, setMode] = useState<"direct" | "ahp">("direct");
  const [judg, setJudg] = useState<Record<string, number>>({});
  const n = items.length;
  const total = weights.reduce((a, b) => a + (Number(b) || 0), 0);
  const result = useMemo(() => (n > 1 ? ahp(matrixFromJudgements(n, judg)) : null), [n, judg]);
  const ahpPct = result ? toPercent(result.weights) : [];
  const tooMany = n > 12;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title && <div className="text-sm font-medium text-ink">{title}</div>}
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
          <button type="button" onClick={() => setMode("direct")} className={clsx("rounded-md px-2.5 py-1", mode === "direct" ? "bg-white font-medium shadow-sm" : "text-slate-500")}>
            Direct weights
          </button>
          <button type="button" disabled={tooMany || n < 2} onClick={() => setMode("ahp")} className={clsx("rounded-md px-2.5 py-1 disabled:opacity-40", mode === "ahp" ? "bg-white font-medium shadow-sm" : "text-slate-500")}>
            AHP pairwise
          </button>
        </div>
      </div>

      {mode === "direct" ? (
        <div className={clsx("grid gap-2", compact ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
          {items.map((it, i) => {
            const pct = total > 0 ? (100 * (Number(weights[i]) || 0)) / total : 0;
            return (
              <div key={i} className="rounded-lg border border-slate-200 p-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-slate-700" title={it}>{it}</span>
                  <span className="text-xs tabular-nums text-slate-500">{pct.toFixed(1)}%</span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <input type="range" min={0} max={100} step={1} value={Number(weights[i]) || 0} onChange={(e) => onChange(weights.map((w, j) => (j === i ? Number(e.target.value) : w)))} className="w-full accent-brand-600" />
                  <input type="number" min={0} step="any" className="input-sm w-16" value={weights[i] ?? 0} onChange={(e) => onChange(weights.map((w, j) => (j === i ? Number(e.target.value) : w)))} />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            For each pair, slide towards the item that matters more (Saaty 1–9 scale). Weights are the principal eigenvector; a consistency ratio (CR) up to 0.10 is acceptable.
          </p>
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {items.flatMap((a, i) =>
              items.slice(i + 1).map((b, k) => {
                const j = i + 1 + k;
                const key = `${i}-${j}`;
                const v = judg[key] ?? 1;
                const slider = v === 1 ? 0 : v > 0 ? -(v - 1) : Math.abs(v) - 1; // left = a more important
                const strength = Math.abs(v) <= 1 ? 1 : Math.abs(v);
                return (
                  <div key={key} className="rounded-lg border border-slate-200 p-2">
                    <div className="flex justify-between gap-2 text-xs">
                      <span className={clsx("truncate", v > 1 && "font-semibold text-brand-700")}>{a}</span>
                      <span className={clsx("truncate text-right", v < -1 && "font-semibold text-brand-700")}>{b}</span>
                    </div>
                    <input
                      type="range"
                      min={-8}
                      max={8}
                      step={1}
                      value={slider}
                      onChange={(e) => {
                        const s = Number(e.target.value);
                        const val = s === 0 ? 1 : s < 0 ? 1 - s : -(1 + s);
                        setJudg({ ...judg, [key]: val });
                      }}
                      className="w-full accent-brand-600"
                    />
                    <div className="text-center text-[11px] text-slate-500">
                      {strength === 1 ? "Equal importance" : `${v > 0 ? a : b}: ${SAATY_LABELS[strength]} (${strength})`}
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {result && (
            <div className="rounded-lg bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={clsx("text-xs font-medium", result.consistent ? "text-emerald-700" : "text-rose-700")}>
                  CR = {result.cr.toFixed(3)} {result.consistent ? "– consistent" : "– inconsistent, revisit judgements"} · λmax {result.lambdaMax.toFixed(3)}
                </div>
                <button type="button" className="btn-primary btn-sm" onClick={() => { onChange(ahpPct); setMode("direct"); }}>
                  Apply these weights
                </button>
              </div>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {items.map((it, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-40 truncate" title={it}>{it}</span>
                    <div className="h-1.5 flex-1 rounded bg-slate-200"><div className="h-1.5 rounded bg-brand-500" style={{ width: `${ahpPct[i]}%` }} /></div>
                    <span className="w-10 text-right tabular-nums">{ahpPct[i]}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {tooMany && <p className="text-xs text-slate-400">AHP is available for up to 12 items; use direct weights here.</p>}
    </div>
  );
}
