import Link from "next/link";
import { notFound } from "next/navigation";
import { q, one } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader, Card, KV, StatusBadge, Badge, Stat, ScorePill, Empty, Progress } from "@/components/ui";
import { LinesChart, BarsChart } from "@/components/charts";
import { money, date, compact, stageLabel } from "@/lib/format";
import VendorStatus from "./VendorStatus";
import QualityForm from "@/components/QualityForm";

export default async function VendorDetail({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireOrgPage();
  const id = Number((await params).id);
  const v = await one("SELECT * FROM vendors WHERE id=$1 AND org_id=$2", [id, s.orgId]);
  if (!v) notFound();
  const [cats, quotes, quality, pos, snaps] = await Promise.all([
    q("SELECT id, name FROM equipment_categories WHERE id = ANY($1::int[])", [(v.categories || []).map(Number)]),
    q(`SELECT qt.*, r.rfq_number, r.title, r.category_name, r.currency AS rfq_currency, r.status AS rfq_status FROM quotations qt JOIN rfqs r ON r.id=qt.rfq_id
       WHERE qt.vendor_id=$1 AND qt.status <> 'draft' ORDER BY qt.submitted_at DESC NULLS LAST`, [id]),
    q("SELECT qr.*, c.name AS category FROM quality_records qr LEFT JOIN equipment_categories c ON c.id=qr.category_id WHERE qr.vendor_id=$1 ORDER BY inspected_on DESC", [id]),
    q("SELECT * FROM purchase_orders WHERE vendor_id=$1 ORDER BY created_at DESC", [id]),
    q("SELECT id, rfq_number, awarded_at, evaluation_snapshot FROM rfqs WHERE evaluation_snapshot IS NOT NULL AND org_id=$1 ORDER BY awarded_at", [s.orgId]),
  ]);
  const evalHistory = snaps
    .map((r) => {
      const me = (r.evaluation_snapshot?.results || []).find((x: any) => x.vendorId === id);
      return me ? { rfq: r.rfq_number, Technical: me.technical, Cost: me.cost, "T&C": me.terms, rank: me.rank } : null;
    })
    .filter(Boolean) as any[];
  const priceSeries = [...quotes].reverse().map((x) => ({ rfq: x.rfq_number, quoted: Number(x.total_amount) || 0 }));
  const avgQ = quality.length ? quality.reduce((a, r) => a + Number(r.score), 0) / quality.length : null;
  const ncr = quality.reduce((a, r) => a + Number(r.ncr_count), 0);
  const delivered = pos.filter((p) => p.delivered_on && p.expected_delivery);
  const onTime = delivered.length ? (100 * delivered.filter((p) => new Date(p.delivered_on) <= new Date(p.expected_delivery)).length) / delivered.length : null;
  const wins = quotes.filter((x) => x.status === "awarded").length;
  return (
    <>
      <PageHeader back={{ href: "/vendors", label: "Vendors" }} title={v.company_name} subtitle={<span className="flex items-center gap-2"><StatusBadge status={v.status} /> {v.email}</span>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Bids" value={quotes.length} />
        <Stat label="Win rate" value={quotes.length ? `${Math.round((100 * wins) / quotes.length)}%` : "—"} hint={`${wins} award(s)`} />
        <Stat label="PO value" value={compact(pos.reduce((a, p) => a + Number(p.amount || 0), 0))} />
        <Stat label="Avg quality" value={avgQ === null ? "—" : avgQ.toFixed(1)} hint={`${ncr} NCR(s)`} tone={avgQ !== null && avgQ < 60 ? "red" : "green"} />
        <Stat label="On-time delivery" value={onTime === null ? "—" : `${Math.round(onTime)}%`} hint={`${delivered.length} delivered PO(s)`} tone="blue" />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Company profile" className="lg:col-span-2">
          <KV items={[
            ["Contact", v.contact_person], ["Phone", v.phone], ["Website", v.website], ["Address", [v.address, v.city, v.country].filter(Boolean).join(", ")],
            ["GSTIN / Tax ID", v.tax_id], ["Established", v.year_established], ["Annual turnover", v.annual_turnover ? money(v.annual_turnover) : null], ["Employees", v.employees],
            ["Manufacturing capacity", v.manufacturing_capacity], ["Registered", date(v.created_at)],
          ]} />
          <div className="mt-4">
            <div className="label">Supplies</div>
            <div className="flex flex-wrap gap-1.5">{cats.map((c) => <Badge key={c.id} tone="teal">{c.name}</Badge>)}{cats.length === 0 && <span className="text-sm text-slate-400">—</span>}</div>
          </div>
          <div className="mt-3">
            <div className="label">Certifications</div>
            <div className="flex flex-wrap gap-1.5">{(v.certifications || []).map((c: string) => <Badge key={c} tone="blue">{c}</Badge>)}{!(v.certifications || []).length && <span className="text-sm text-slate-400">—</span>}</div>
          </div>
          {v.experience && <div className="mt-3"><div className="label">Experience & references</div><p className="whitespace-pre-wrap text-sm text-slate-700">{v.experience}</p></div>}
        </Card>
        <Card title="Approval & notes">
          {can.edit(s.role) ? <VendorStatus id={v.id} status={v.status} notes={v.org_notes} /> : <p className="text-sm">{v.org_notes || "—"}</p>}
        </Card>
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Quoted prices over time"><LinesChart data={priceSeries} xKey="rfq" lines={[{ key: "quoted", name: "Quoted total" }]} /></Card>
        <Card title="Evaluation scores in awarded RFQs"><BarsChart data={evalHistory} xKey="rfq" bars={[{ key: "Technical" }, { key: "Cost" }, { key: "T&C" }]} yDomain={[0, 100]} /></Card>
      </div>
      <Card title={`Quality & inspection history (${quality.length})`} className="mt-4" actions={can.evaluate(s.role) ? <QualityForm vendorId={v.id} /> : null} bodyClass="p-0">
        {quality.length === 0 ? <div className="p-4"><Empty title="No inspection records yet" hint="Record FAT, hydrotest, NDT or site results; they feed future technical scores." /></div> : (
          <div className="overflow-x-auto"><table className="tbl">
            <thead><tr><th>Date</th><th>Type</th><th>Equipment</th><th>Result</th><th className="text-right">Score</th><th className="text-right">NCRs</th><th>Inspector</th><th>Remarks</th></tr></thead>
            <tbody>{quality.map((r) => <tr key={r.id}><td className="text-xs">{date(r.inspected_on)}</td><td>{r.inspection_type}</td><td className="text-xs">{r.category ?? "—"}</td><td><StatusBadge status={r.result} /></td><td className="text-right"><ScorePill value={Number(r.score)} /></td><td className="text-right">{r.ncr_count}</td><td className="text-xs">{r.inspector}</td><td className="text-xs">{r.remarks}</td></tr>)}</tbody>
          </table></div>
        )}
      </Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title={`Quotations (${quotes.length})`} bodyClass="p-0">
          <div className="overflow-x-auto"><table className="tbl">
            <thead><tr><th>RFQ</th><th>Status</th><th className="text-right">Total</th><th>Submitted</th></tr></thead>
            <tbody>{quotes.map((x) => <tr key={x.id}><td><Link href={`/rfqs/${x.rfq_id}?tab=quotations`} className="text-brand-700 hover:underline">{x.rfq_number}</Link><div className="text-xs text-slate-500">{x.title}</div></td><td><StatusBadge status={x.status} /></td><td className="text-right tabular-nums">{money(x.total_amount, x.rfq_currency)}</td><td className="text-xs">{date(x.submitted_at)}</td></tr>)}</tbody>
          </table></div>
        </Card>
        <Card title={`Purchase orders (${pos.length})`} bodyClass="p-0">
          <div className="overflow-x-auto"><table className="tbl">
            <thead><tr><th>PO</th><th>Stage</th><th className="text-right">Value</th></tr></thead>
            <tbody>{pos.map((p) => <tr key={p.id}><td><Link href={`/orders/${p.id}`} className="text-brand-700 hover:underline">{p.po_number}</Link><div className="text-xs text-slate-500">{p.title}</div></td><td className="w-40"><div className="text-xs">{stageLabel(p.status)}</div><Progress value={p.progress} /></td><td className="text-right tabular-nums">{money(p.amount, p.currency)}</td></tr>)}</tbody>
          </table></div>
        </Card>
      </div>
    </>
  );
}
