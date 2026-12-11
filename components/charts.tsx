"use client";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ScatterChart, Scatter, ZAxis,
  ReferenceLine, LabelList,
} from "recharts";

export const PALETTE = ["#0d8a76", "#6366f1", "#f59e0b", "#ef4444", "#0ea5e9", "#a855f7", "#84cc16", "#ec4899", "#14b8a6", "#f97316"];

const fmt = (v: any) => (typeof v === "number" ? (Math.abs(v) >= 1000 ? new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(v) : Number(v.toFixed(2))) : v);

export function DonutChart({ data, height = 240 }: { data: { name: string; value: number }[]; height?: number }) {
  if (!data.length || data.every((d) => !d.value)) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2}>
          {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
        </Pie>
        <Tooltip formatter={fmt} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function BarsChart({ data, xKey, bars, height = 260, stacked, layout = "horizontal", yDomain }: { data: any[]; xKey: string; bars: { key: string; name?: string; color?: string }[]; height?: number; stacked?: boolean; layout?: "horizontal" | "vertical"; yDomain?: [number, number] }) {
  if (!data.length) return <NoData />;
  const vertical = layout === "vertical";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout={layout} margin={{ top: 8, right: 12, left: vertical ? 8 : -8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        {vertical ? (
          <>
            <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={fmt} domain={yDomain} />
            <YAxis type="category" dataKey={xKey} tick={{ fontSize: 11 }} width={110} />
          </>
        ) : (
          <>
            <XAxis dataKey={xKey} tick={{ fontSize: 11 }} interval={0} angle={data.length > 5 ? -20 : 0} textAnchor={data.length > 5 ? "end" : "middle"} height={data.length > 5 ? 56 : 30} />
            <YAxis tick={{ fontSize: 11 }} tickFormatter={fmt} domain={yDomain} />
          </>
        )}
        <Tooltip formatter={fmt} />
        {bars.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {bars.map((b, i) => (
          <Bar key={b.key} dataKey={b.key} name={b.name || b.key} stackId={stacked ? "s" : undefined} fill={b.color || PALETTE[i % PALETTE.length]} radius={stacked ? 0 : [4, 4, 0, 0]} maxBarSize={64} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function LinesChart({ data, xKey, lines, height = 260, refX, yDomain }: { data: any[]; xKey: string; lines: { key: string; name?: string; color?: string; dashed?: boolean }[]; height?: number; refX?: number; yDomain?: [number | string, number | string] }) {
  if (!data.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 12, left: -8, bottom: 4 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey={xKey} tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 11 }} tickFormatter={fmt} domain={yDomain as any} />
        <Tooltip formatter={fmt} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {refX !== undefined && <ReferenceLine x={refX} stroke="#64748b" strokeDasharray="4 4" label={{ value: "current", fontSize: 10, fill: "#64748b" }} />}
        {lines.map((l, i) => (
          <Line key={l.key} type="monotone" dataKey={l.key} name={l.name || l.key} stroke={l.color || PALETTE[i % PALETTE.length]} strokeWidth={2} dot={data.length < 4 ? { r: 4 } : false} strokeDasharray={l.dashed ? "5 4" : undefined} connectNulls />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function RadarCompare({ data, series, height = 300 }: { data: any[]; series: string[]; height?: number }) {
  if (!data.length || !series.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="70%">
        <PolarGrid />
        <PolarAngleAxis dataKey="axis" tick={{ fontSize: 11 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 9 }} />
        {series.map((s, i) => (
          <Radar key={s} name={s} dataKey={s} stroke={PALETTE[i % PALETTE.length]} fill={PALETTE[i % PALETTE.length]} fillOpacity={0.12} />
        ))}
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Tooltip formatter={fmt} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function TradeoffScatter({ points, height = 300, currency = "INR" }: { points: { name: string; cost: number; technical: number; terms: number; pareto: boolean; winner?: boolean }[]; height?: number; currency?: string }) {
  if (!points.length) return <NoData />;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ScatterChart margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis type="number" dataKey="cost" name={`Evaluated cost (${currency})`} tick={{ fontSize: 11 }} tickFormatter={fmt} domain={["auto", "auto"]} />
        <YAxis type="number" dataKey="technical" name="Technical" tick={{ fontSize: 11 }} domain={[(min: number) => Math.max(0, Math.floor(min - 5)), (max: number) => Math.min(100, Math.ceil(max + 2))]} />
        <ZAxis type="number" dataKey="terms" range={[80, 400]} name="T&C score" />
        <Tooltip cursor={{ strokeDasharray: "3 3" }} formatter={fmt} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Scatter name="Efficient (non-dominated)" data={points.filter((p) => p.pareto)} fill="#0d8a76">
          <LabelList dataKey="name" position="top" style={{ fontSize: 10 }} />
        </Scatter>
        <Scatter name="Dominated" data={points.filter((p) => !p.pareto)} fill="#94a3b8">
          <LabelList dataKey="name" position="top" style={{ fontSize: 10 }} />
        </Scatter>
      </ScatterChart>
    </ResponsiveContainer>
  );
}

export function NoData() {
  return <div className="flex h-40 items-center justify-center text-sm text-slate-400">No data yet</div>;
}
