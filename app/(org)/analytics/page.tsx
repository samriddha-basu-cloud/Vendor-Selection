import Link from "next/link";
import { q } from "@/lib/db";
import { requireOrgPage } from "@/lib/auth";
import { PageHeader, Card, Stat, ScorePill, Empty, StatusBadge } from "@/components/ui";
import { LinesChart, BarsChart, DonutChart } from "@/components/charts";
import { money, compact, date } from "@/lib/format";

export default async function Analytics({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const s = await requireOrgPage();
  const sp = await searchParams;
  const cat = sp.category ? Number(sp.category) : null;
  const cats = await q("SELECT id, name FROM equipment_categories WHERE org_id=$1 ORDER BY name", [s.orgId]);
  const catFilter = cat ? "AND r.category_id = $2" : "";
  const p: unknown[] = cat ? [s.orgId, cat] : [s.orgId];
  const [rfqStats, vendorBoard, qualityDist, recentQuality, typical] = await Promise.all([
    q(
      `SELECT r.id, r.rfq_number, r.title, r.category_name, r.type_name, r.quantity, r.currency, r.estimated_budget, r.status,
         COALESCE(r.published_at, r.created_at) AS dt,
         (SELECT COUNT(*)::int FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded','not_awarded')) AS bids,
         (SELECT MIN(total_amount)::float FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded','not_awarded')) AS l1,
         (SELECT AVG(total_amount)::float FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded','not_awarded')) AS avg_quote,
         (SELECT MAX(total_amount)::float FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded','not_awarded')) AS max_quote,
         po.amount::float AS awarded, v.company_name AS awardee
       FROM rfqs r LEFT JOIN purchase_orders po ON po.rfq_id=r.id LEFT JOIN vendors v ON v.id=po.vendor_id
       WHERE r.org_id=$1 AND r.status <> 'draft' ${catFilter} ORDER BY dt`,
      p
    ),
    q(
      `SELECT v.id, v.company_name, v.status,
        COUNT(DISTINCT qt.id) FILTER (WHERE qt.status IN ('submitted','awarded','not_awarded'))::int AS bids,
        COUNT(DISTINCT qt.id) FILTER (WHERE qt.status='awarded')::int AS wins,
        (SELECT AVG(score)::float FROM quality_records qr WHERE qr.vendor_id=v.id ${cat ? "AND qr.category_id=$2" : ""}) AS quality,
        (SELECT COALESCE(SUM(ncr_count),0)::int FROM quality_records qr WHERE qr.vendor_id=v.id ${cat ? "AND qr.category_id=$2" : ""}) AS ncrs,
        (SELECT COALESCE(SUM(amount),0)::float FROM purchase_orders po WHERE po.vendor_id=v.id ${cat ? "AND po.category_id=$2" : ""}) AS po_value,
        (SELECT COUNT(*)::int FROM purchase_orders po WHERE po.vendor_id=v.id AND po.delivered_on IS NOT NULL AND po.expected_delivery IS NOT NULL ${cat ? "AND po.category_id=$2" : ""}) AS delivered,
        (SELECT COUNT(*)::int FROM purchase_orders po WHERE po.vendor_id=v.id AND po.delivered_on <= po.expected_delivery ${cat ? "AND po.category_id=$2" : ""}) AS on_time,
        AVG(qt.delivery_weeks)::float AS avg_delivery
       FROM vendors v LEFT JOIN quotations qt ON qt.vendor_id=v.id
         ${cat ? "AND qt.rfq_id IN (SELECT id FROM rfqs WHERE category_id=$2)" : ""}
       WHERE v.org_id=$1
       GROUP BY v.id HAVING COUNT(qt.id) > 0 OR (SELECT COUNT(*) FROM quality_records qr WHERE qr.vendor_id=v.id) > 0
       ORDER BY wins DESC, bids DESC`,
      p
    ),
    q(`SELECT result AS name, COUNT(*)::int AS value FROM quality_records qr WHERE qr.org_id=$1 ${cat ? "AND qr.category_id=$2" : ""} GROUP BY result`, p),
    q(`SELECT qr.*, v.company_name, c.name AS category FROM quality_records qr JOIN vendors v ON v.id=qr.vendor_id LEFT JOIN equipment_categories c ON c.id=qr.category_id WHERE qr.org_id=$1 ${cat ? "AND qr.category_id=$2" : ""} ORDER BY inspected_on DESC LIMIT 10`, p),
    q(
      `SELECT AVG(qt.delivery_weeks)::float AS weeks, MIN(qt.total_amount / NULLIF(r.quantity,0))::float AS unit_min,
        AVG(qt.total_amount / NULLIF(r.quantity,0))::float AS unit_avg, MAX(qt.total_amount / NULLIF(r.quantity,0))::float AS unit_max, COUNT(*)::int AS n
       FROM quotations qt JOIN rfqs r ON r.id=qt.rfq_id WHERE r.org_id=$1 AND qt.status IN ('submitted','awarded','not_awarded') ${catFilter}`,
      p
    ),
  ]);
  const trend = rfqStats.filter((r) => r.bids > 0).map((r) => ({ rfq: r.rfq_number, "Lowest quote": r.l1, "Average quote": r.avg_quote, Awarded: r.awarded, Budget: r.estimated_budget ? Number(r.estimated_budget) : null }));
  const awarded = rfqStats.filter((r) => r.awarded);
  const totalAwarded = awarded.reduce((a, r) => a + r.awarded, 0);
  const savingsBase = awarded.filter((r) => r.estimated_budget);
  const savings = savingsBase.reduce((a, r) => a + (Number(r.estimated_budget) - r.awarded), 0);
  const t = typical[0] || {};
  const spendByVendor = vendorBoard.filter((v) => v.po_value > 0).map((v) => ({ vendor: v.company_name, value: v.po_value }));
  return (
    <>
      <PageHeader
        title="History & analytics"
        subtitle="Past prices, awards, quality checks and vendor performance – your reference for future purchases"
        actions={
          <form className="flex flex-wrap gap-2">
            <select name="category" defaultValue={sp.category || ""} className="input w-full sm:w-56">
              <option value="">All equipment categories</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn-secondary">Apply</button>
          </form>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="RFQs with bids" value={trend.length} hint={`${t.n ?? 0} quotations`} />
        <Stat label="Awarded value" value={compact(totalAwarded)} hint={`${awarded.length} award(s)`} tone="violet" />
        <Stat label="Savings vs budget" value={savingsBase.length ? compact(savings) : "—"} hint={savingsBase.length ? `${((100 * savings) / savingsBase.reduce((a, r) => a + Number(r.estimated_budget), 0)).toFixed(1)}% of budget` : "No budgets set"} tone="green" />
        <Stat label="Typical delivery" value={t.weeks ? `${Math.round(t.weeks)} wks` : "—"} hint={t.unit_avg ? `Avg unit price ${compact(t.unit_avg)} (${compact(t.unit_min)}–${compact(t.unit_max)})` : undefined} tone="blue" />
      </div>
      <Card title="Price history per RFQ" className="mb-4">
        <LinesChart data={trend} xKey="rfq" lines={[{ key: "Lowest quote", color: "#0d8a76" }, { key: "Average quote", color: "#6366f1" }, { key: "Awarded", color: "#f59e0b" }, { key: "Budget", color: "#94a3b8", dashed: true }]} height={300} />
      </Card>
      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <Card title="Awarded spend by vendor" className="lg:col-span-2"><BarsChart data={spendByVendor} xKey="vendor" bars={[{ key: "value", name: "PO value" }]} /></Card>
        <Card title="Inspection outcomes"><DonutChart data={qualityDist as any} /></Card>
      </div>
      <Card title="Vendor performance league" className="mb-4" bodyClass="p-0">
        {vendorBoard.length === 0 ? <div className="p-4"><Empty title="No vendor activity yet" /></div> : (
          <div className="overflow-x-auto"><table className="tbl">
            <thead><tr><th>Vendor</th><th className="text-right">Bids</th><th className="text-right">Wins</th><th className="text-right">Win rate</th><th className="text-right">Avg quality</th><th className="text-right">NCRs</th><th className="text-right">On-time</th><th className="text-right">Avg delivery</th><th className="text-right">PO value</th></tr></thead>
            <tbody>
              {vendorBoard.map((v) => (
                <tr key={v.id}>
                  <td><Link href={`/vendors/${v.id}`} className="font-medium text-brand-700 hover:underline">{v.company_name}</Link> <StatusBadge status={v.status} /></td>
                  <td className="text-right">{v.bids}</td><td className="text-right">{v.wins}</td>
                  <td className="text-right">{v.bids ? `${Math.round((100 * v.wins) / v.bids)}%` : "—"}</td>
                  <td className="text-right"><ScorePill value={v.quality} /></td>
                  <td className="text-right">{v.ncrs}</td>
                  <td className="text-right">{v.delivered ? `${Math.round((100 * v.on_time) / v.delivered)}%` : "—"}</td>
                  <td className="text-right">{v.avg_delivery ? `${Math.round(v.avg_delivery)} wks` : "—"}</td>
                  <td className="text-right tabular-nums">{compact(v.po_value)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Past RFQs – price reference" bodyClass="p-0">
          <div className="max-h-[30rem] overflow-auto"><table className="tbl">
            <thead><tr><th>RFQ</th><th className="text-right">Bids</th><th className="text-right">Lowest</th><th className="text-right">Awarded</th><th>Vendor</th></tr></thead>
            <tbody>
              {[...rfqStats].reverse().map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/rfqs/${r.id}`} className="text-brand-700 hover:underline">{r.rfq_number}</Link><div className="text-xs text-slate-500">{r.title} · {date(r.dt)}</div></td>
                  <td className="text-right">{r.bids}</td>
                  <td className="text-right tabular-nums">{money(r.l1, r.currency)}</td>
                  <td className="text-right tabular-nums">{money(r.awarded, r.currency)}</td>
                  <td className="text-xs">{r.awardee ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </Card>
        <Card title="Recent quality checks" bodyClass="p-0">
          <div className="overflow-x-auto"><table className="tbl">
            <thead><tr><th>Date</th><th>Vendor</th><th>Check</th><th>Result</th><th className="text-right">Score</th></tr></thead>
            <tbody>
              {recentQuality.map((r) => <tr key={r.id}><td className="text-xs">{date(r.inspected_on)}</td><td className="text-xs">{r.company_name}<div className="text-slate-500">{r.category}</div></td><td className="text-xs">{r.inspection_type}</td><td><StatusBadge status={r.result} /></td><td className="text-right"><ScorePill value={Number(r.score)} /></td></tr>)}
              {recentQuality.length === 0 && <tr><td colSpan={5} className="py-6 text-center text-slate-400">No inspections recorded</td></tr>}
            </tbody>
          </table></div>
        </Card>
      </div>
    </>
  );
}
