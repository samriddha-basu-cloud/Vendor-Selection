import Link from "next/link";
import { FileText, Users, Truck, IndianRupee, Timer, TrendingDown, Inbox, AlertTriangle } from "lucide-react";
import { q, one, getOrg } from "@/lib/db";
import { requireOrgPage } from "@/lib/auth";
import { PageHeader, Card, Stat, StatusBadge, Empty, Badge, Progress } from "@/components/ui";
import { DonutChart, BarsChart, LinesChart } from "@/components/charts";
import { money, compact, date, dateTime, stageLabel } from "@/lib/format";

export default async function Dashboard() {
  const s = await requireOrgPage();
  const org = await getOrg(s.orgId);
  const cur = org.currency || "INR";
  const O = [s.orgId];
  const [byStatus, kpi, spend, monthly, deadlines, expiring, pendingVendors, recent, openPos] = await Promise.all([
    q("SELECT status, COUNT(*)::int AS n FROM rfqs WHERE org_id=$1 GROUP BY status", O),
    one(`SELECT
      (SELECT COUNT(*)::int FROM rfqs WHERE org_id=$1 AND status IN ('published','evaluation')) AS active_rfqs,
      (SELECT COUNT(*)::int FROM quotations qt JOIN rfqs r ON r.id=qt.rfq_id WHERE r.org_id=$1 AND qt.status IN ('submitted','awarded','not_awarded')) AS quotes,
      (SELECT COUNT(*)::int FROM vendors WHERE org_id=$1 AND status='approved') AS vendors_ok,
      (SELECT COUNT(*)::int FROM vendors WHERE org_id=$1 AND status='pending') AS vendors_pending,
      (SELECT COUNT(*)::int FROM purchase_orders WHERE org_id=$1 AND status NOT IN ('commissioned','closed')) AS open_pos,
      (SELECT COALESCE(SUM(amount),0)::float FROM purchase_orders WHERE org_id=$1) AS awarded_value,
      (SELECT COALESCE(SUM(r.estimated_budget - p.amount),0)::float FROM purchase_orders p JOIN rfqs r ON r.id=p.rfq_id WHERE p.org_id=$1 AND r.estimated_budget IS NOT NULL) AS savings,
      (SELECT COALESCE(SUM(r.estimated_budget),0)::float FROM purchase_orders p JOIN rfqs r ON r.id=p.rfq_id WHERE p.org_id=$1 AND r.estimated_budget IS NOT NULL) AS budget_base,
      (SELECT AVG(EXTRACT(EPOCH FROM (awarded_at - published_at))/86400)::float FROM rfqs WHERE org_id=$1 AND awarded_at IS NOT NULL AND published_at IS NOT NULL) AS cycle_days`, O),
    q(`SELECT COALESCE(r.category_name,'Other') AS name, SUM(p.amount)::float AS value FROM purchase_orders p LEFT JOIN rfqs r ON r.id=p.rfq_id WHERE p.org_id=$1 GROUP BY 1 ORDER BY 2 DESC LIMIT 8`, O),
    q(`SELECT to_char(date_trunc('month', p.created_at),'Mon YY') AS month, date_trunc('month', p.created_at) AS m, SUM(p.amount)::float AS awarded, COALESCE(SUM(r.estimated_budget),0)::float AS budget
       FROM purchase_orders p LEFT JOIN rfqs r ON r.id=p.rfq_id WHERE p.org_id=$1 AND p.created_at > NOW() - INTERVAL '15 months' GROUP BY 1,2 ORDER BY 2`, O),
    q(`SELECT r.id, r.rfq_number, r.title, r.bid_due_date, r.visibility,
        (SELECT COUNT(*)::int FROM rfq_vendors rv WHERE rv.rfq_id=r.id) AS invited,
        (SELECT COUNT(*)::int FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status='submitted') AS submitted
       FROM rfqs r WHERE r.org_id=$1 AND r.status='published' ORDER BY r.bid_due_date NULLS LAST LIMIT 6`, O),
    q(`SELECT qt.id, qt.valid_until, qt.validity_status, v.company_name, r.id AS rfq_id, r.rfq_number FROM quotations qt
       JOIN vendors v ON v.id=qt.vendor_id JOIN rfqs r ON r.id=qt.rfq_id
       WHERE r.org_id=$1 AND qt.status='submitted' AND r.status IN ('published','evaluation') AND qt.valid_until IS NOT NULL AND qt.valid_until <= CURRENT_DATE + 15
       ORDER BY qt.valid_until LIMIT 6`, O),
    q("SELECT id, company_name, city, country, created_at FROM vendors WHERE org_id=$1 AND status='pending' ORDER BY created_at DESC LIMIT 5", O),
    q("SELECT * FROM audit_logs WHERE org_id=$1 ORDER BY created_at DESC LIMIT 8", O),
    q(`SELECT p.id, p.po_number, p.title, p.status, p.progress, p.expected_delivery, v.company_name FROM purchase_orders p LEFT JOIN vendors v ON v.id=p.vendor_id
       WHERE p.org_id=$1 AND p.status NOT IN ('commissioned','closed') ORDER BY p.expected_delivery NULLS LAST LIMIT 5`, O),
  ]);
  const savingsPct = kpi?.budget_base ? (100 * kpi.savings) / kpi.budget_base : null;

  return (
    <>
      <PageHeader
        title="Procurement dashboard"
        subtitle="Live view of sourcing events, quotations, awards and orders"
        actions={<Link href="/rfqs/new" className="btn-primary">+ New RFQ</Link>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active RFQs" value={kpi?.active_rfqs ?? 0} hint={`${kpi?.quotes ?? 0} quotations received`} icon={<FileText className="h-5 w-5" />} />
        <Stat label="Approved vendors" value={kpi?.vendors_ok ?? 0} hint={`${kpi?.vendors_pending ?? 0} awaiting approval`} icon={<Users className="h-5 w-5" />} tone="blue" />
        <Stat label="Awarded value" value={compact(kpi?.awarded_value)} hint={`${kpi?.open_pos ?? 0} open purchase orders`} icon={<IndianRupee className="h-5 w-5" />} tone="violet" />
        <Stat
          label="Savings vs budget"
          value={savingsPct === null ? "—" : `${savingsPct.toFixed(1)}%`}
          hint={kpi?.cycle_days ? `Avg. RFQ cycle ${Math.round(kpi.cycle_days)} days` : "Set budgets on RFQs to track"}
          icon={kpi?.cycle_days ? <Timer className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
          tone="green"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="RFQs by status">
          <DonutChart data={byStatus.map((s) => ({ name: s.status, value: s.n }))} />
        </Card>
        <Card title="Awarded value by equipment category" className="lg:col-span-2">
          <BarsChart data={spend} xKey="name" bars={[{ key: "value", name: `Awarded (${cur})` }]} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Monthly awards vs budget (12 months)">
          <LinesChart data={monthly} xKey="month" lines={[{ key: "awarded", name: "Awarded" }, { key: "budget", name: "Budget", dashed: true, color: "#94a3b8" }]} />
        </Card>
        <Card title="Bid deadlines" actions={<Link href="/rfqs" className="text-xs font-medium text-brand-700">All RFQs →</Link>}>
          {deadlines.length === 0 ? (
            <Empty title="No RFQs open for bidding" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {deadlines.map((r) => (
                <li key={r.id} className="py-2.5">
                  <Link href={`/rfqs/${r.id}`} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink">{r.title}</div>
                      <div className="text-xs text-slate-500">{r.rfq_number} · due {dateTime(r.bid_due_date)}</div>
                    </div>
                    <Badge tone={r.submitted ? "green" : "amber"}>{r.submitted}/{r.invited} bids</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title={<span className="flex items-center gap-1.5"><AlertTriangle className="h-4 w-4 text-amber-500" /> Quotation validity expiring (15 days)</span>}>
          {expiring.length === 0 ? (
            <div className="text-sm text-slate-500">Nothing expiring soon.</div>
          ) : (
            <ul className="space-y-2">
              {expiring.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-2 text-sm">
                  <Link href={`/rfqs/${e.rfq_id}?tab=quotations`} className="min-w-0 truncate hover:underline">{e.company_name} <span className="text-slate-400">· {e.rfq_number}</span></Link>
                  <Badge tone={new Date(e.valid_until) < new Date() ? "red" : "amber"}>{date(e.valid_until)}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={<span className="flex items-center gap-1.5"><Inbox className="h-4 w-4 text-sky-500" /> Vendors awaiting approval</span>} actions={<Link href="/vendors?status=pending" className="text-xs font-medium text-brand-700">Review →</Link>}>
          {pendingVendors.length === 0 ? (
            <div className="text-sm text-slate-500">No pending registrations.</div>
          ) : (
            <ul className="space-y-2">
              {pendingVendors.map((v) => (
                <li key={v.id} className="flex items-center justify-between text-sm">
                  <Link href={`/vendors/${v.id}`} className="truncate hover:underline">{v.company_name}</Link>
                  <span className="text-xs text-slate-500">{date(v.created_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={<span className="flex items-center gap-1.5"><Truck className="h-4 w-4 text-violet-500" /> Orders in progress</span>} actions={<Link href="/orders" className="text-xs font-medium text-brand-700">All →</Link>}>
          {openPos.length === 0 ? (
            <div className="text-sm text-slate-500">No open purchase orders.</div>
          ) : (
            <ul className="space-y-3">
              {openPos.map((p) => (
                <li key={p.id}>
                  <Link href={`/orders/${p.id}`} className="block">
                    <div className="flex justify-between text-sm"><span className="truncate font-medium">{p.po_number}</span><span className="text-xs text-slate-500">{stageLabel(p.status)}</span></div>
                    <div className="mb-1 truncate text-xs text-slate-500">{p.company_name}</div>
                    <Progress value={p.progress} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Recent activity" className="mt-4" actions={<Link href="/audit" className="text-xs font-medium text-brand-700">Audit trail →</Link>}>
        <ul className="divide-y divide-slate-100 text-sm">
          {recent.map((a) => (
            <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span><span className="font-medium">{a.actor_name}</span> <span className="text-slate-500">{a.action.replace(/[._]/g, " ")}</span> {a.entity && <span className="text-slate-400">({a.entity} #{a.entity_id})</span>}</span>
              <span className="text-xs text-slate-400">{dateTime(a.created_at)}</span>
            </li>
          ))}
        </ul>
      </Card>
      <p className="mt-4 text-xs text-slate-400">Values in {cur}. Total awarded: {money(kpi?.awarded_value, cur)}.</p>
    </>
  );
}
