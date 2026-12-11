import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { q, one } from "@/lib/db";
import { requireOrgPage, can } from "@/lib/auth";
import { runEvaluation } from "@/lib/evaluation";
import { PageHeader, Card, Tabs, StatusBadge, Badge, KV, Empty } from "@/components/ui";
import { money, date, dateTime, RULE_LABELS, TERM_CATEGORIES, TERM_TYPE_LABELS } from "@/lib/format";
import { RfqActions, InviteVendors, AllowRevision, ValidityActions } from "./RfqActions";
import EvaluationPanel from "./EvaluationPanel";
import AwardForm from "./AwardForm";
import Messages from "@/components/Messages";

const FLOW = ["draft", "published", "evaluation", "awarded", "closed"];

export default async function RfqDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const s = await requireOrgPage();
  const { id } = await params;
  const tab = (await searchParams).tab || "overview";
  const ev = await runEvaluation(Number(id), s.orgId);
  if (!ev) notFound();
  const { bundle, result } = ev;
  const { rfq, specs, heads, terms } = bundle;
  const canEdit = can.edit(s.role);

  const [invitees, allQuotes, messages, logs, po] = await Promise.all([
    q(`SELECT rv.*, v.company_name, v.status AS vendor_status, v.certifications, qt.status AS quote_status, qt.total_amount, qt.submitted_at, qt.revision
       FROM rfq_vendors rv JOIN vendors v ON v.id=rv.vendor_id LEFT JOIN quotations qt ON qt.rfq_id=rv.rfq_id AND qt.vendor_id=rv.vendor_id
       WHERE rv.rfq_id=$1 ORDER BY v.company_name`, [rfq.id]),
    q(`SELECT qt.*, v.company_name FROM quotations qt JOIN vendors v ON v.id=qt.vendor_id WHERE qt.rfq_id=$1 AND qt.status <> 'draft' ORDER BY qt.total_amount NULLS LAST`, [rfq.id]),
    q(`SELECT m.*, v.company_name AS vendor_name FROM rfq_messages m LEFT JOIN vendors v ON v.id=m.vendor_id WHERE m.rfq_id=$1 ORDER BY m.created_at`, [rfq.id]),
    q("SELECT * FROM audit_logs WHERE rfq_id=$1 AND org_id=$2 ORDER BY created_at DESC LIMIT 100", [rfq.id, s.orgId]),
    one("SELECT * FROM purchase_orders WHERE rfq_id=$1 ORDER BY id DESC LIMIT 1", [rfq.id]),
  ]);
  const ids = allQuotes.map((x) => x.id);
  const [qs, qc, qtm, revs] = ids.length
    ? await Promise.all([
        q("SELECT * FROM quote_specs WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT * FROM quote_costs WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT * FROM quote_terms WHERE quotation_id = ANY($1::int[])", [ids]),
        q("SELECT quotation_id, revision, total_amount, created_at FROM quotation_revisions WHERE quotation_id = ANY($1::int[]) ORDER BY revision", [ids]),
      ])
    : [[], [], [], []];
  const candidates = await q(
    `SELECT id, company_name FROM vendors WHERE status='approved' AND org_id=$3 AND id NOT IN (SELECT vendor_id FROM rfq_vendors WHERE rfq_id=$1)
     AND ($2::int IS NULL OR categories @> to_jsonb($2::int) OR jsonb_array_length(categories)=0) ORDER BY company_name`,
    [rfq.id, rfq.category_id, s.orgId]
  );

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "vendors", label: `Vendors (${invitees.length})` },
    { key: "quotations", label: `Bid comparison (${allQuotes.length})` },
    { key: "evaluation", label: "Evaluation & ranking" },
    { key: "award", label: rfq.status === "awarded" || rfq.status === "closed" ? "Award" : "Award / PO" },
    { key: "qa", label: `Clarifications (${messages.length})` },
    { key: "activity", label: "Activity" },
  ];
  const stepIdx = FLOW.indexOf(rfq.status);
  const winnerName = rfq.awarded_quotation_id ? allQuotes.find((x) => x.id === rfq.awarded_quotation_id)?.company_name : null;
  const cur = rfq.currency;
  const resp = (arr: any[], qid: number, key: string, id: number) => arr.find((r) => r.quotation_id === qid && r[key] === id);

  return (
    <>
      <PageHeader
        back={{ href: "/rfqs", label: "RFQs" }}
        title={rfq.title}
        subtitle={<span className="flex flex-wrap items-center gap-2">{rfq.rfq_number} <StatusBadge status={rfq.status} /> {rfq.category_name && <Badge tone="teal">{rfq.category_name}{rfq.type_name ? ` · ${rfq.type_name}` : ""}</Badge>}</span>}
        actions={<RfqActions rfq={rfq} canEdit={canEdit} />}
      />
      {rfq.status !== "cancelled" && (
        <div className="no-print mb-5 overflow-x-auto">
          <ol className="flex min-w-max items-center gap-2 text-xs">
            {FLOW.map((f, i) => (
              <li key={f} className="flex items-center gap-2">
                <span className={clsx("rounded-full px-2.5 py-1 font-medium capitalize", i < stepIdx ? "bg-brand-100 text-brand-800" : i === stepIdx ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500")}>{f}</span>
                {i < FLOW.length - 1 && <span className="h-px w-6 bg-slate-300" />}
              </li>
            ))}
          </ol>
        </div>
      )}
      <Tabs tabs={tabs} active={tab} base={`/rfqs/${rfq.id}`} />

      {tab === "overview" && (
        <div className="space-y-4">
          <Card title="Summary">
            <KV items={[
              ["Quantity", `${Number(rfq.quantity)} ${rfq.unit}`],
              ["Plant / project", rfq.plant_location],
              ["Delivery location", rfq.delivery_location],
              ["Incoterm", rfq.incoterm],
              ["Bid due", dateTime(rfq.bid_due_date)],
              ["Required delivery", date(rfq.required_delivery_date)],
              ["Requested validity", `${rfq.validity_days} days`],
              ["Estimated budget", money(rfq.estimated_budget, cur)],
              ["Bidding", rfq.visibility === "open" ? "Open to approved vendors" : "Invited vendors only"],
              ["Required certifications", (rfq.required_certifications || []).join(", ") || "None"],
              ["Awarded to", winnerName ?? "—"],
              ["Published", dateTime(rfq.published_at)],
            ]} />
            {rfq.description && <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{rfq.description}</p>}
          </Card>
          <Card title={`Technical specification (${specs.length})`} bodyClass="p-0">
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead><tr><th>Parameter</th><th>Required</th><th>Rule</th><th className="text-right">Weight</th><th>Mandatory</th><th>Standard</th></tr></thead>
                <tbody>
                  {specs.map((sp: any) => (
                    <tr key={sp.id}><td>{sp.name}</td><td>{sp.required_value || "—"} {sp.unit}</td><td className="text-xs">{RULE_LABELS[sp.rule]}</td><td className="text-right">{sp.weight}</td><td>{sp.mandatory ? <Badge tone="red">Yes</Badge> : "—"}</td><td className="text-xs">{sp.standard_ref}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            <Card title={`P2P cost heads (${heads.length})`} bodyClass="p-0">
              <table className="tbl">
                <thead><tr><th>Cost head</th><th className="text-right">Weight</th></tr></thead>
                <tbody>{heads.map((h: any) => <tr key={h.id}><td>{h.name}<div className="text-xs text-slate-500">{h.description}</div></td><td className="text-right">{h.weight}</td></tr>)}</tbody>
              </table>
            </Card>
            <Card title={`Terms & conditions (${terms.length})`} bodyClass="p-0">
              <div className="max-h-[28rem] overflow-y-auto">
                <table className="tbl">
                  <thead><tr><th>Clause</th><th>Expected</th><th className="text-right">Wt</th><th className="text-right">Load %</th></tr></thead>
                  <tbody>{terms.map((t: any) => <tr key={t.id}><td><span className="mr-1 chip bg-slate-100 text-slate-600">{TERM_CATEGORIES[t.category] ?? t.category}</span>{t.title}{t.mandatory && <span className="ml-1 text-rose-600">*</span>}<div className="text-xs text-slate-500">{TERM_TYPE_LABELS[t.response_type]}</div></td><td className="text-xs">{t.expected_value} {t.unit}</td><td className="text-right">{t.weight}</td><td className="text-right">{t.loading_percent || "—"}</td></tr>)}</tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "vendors" && (
        <div className="space-y-4">
          <Card title="Invited vendors" bodyClass="p-0">
            {invitees.length === 0 ? <div className="p-4"><Empty title="No vendors invited" /></div> : (
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Vendor</th><th>Invitation</th><th>Quotation</th><th>Revision</th><th className="text-right">Quoted total</th><th>Submitted</th><th /></tr></thead>
                  <tbody>
                    {invitees.map((v) => (
                      <tr key={v.vendor_id}>
                        <td><Link href={`/vendors/${v.vendor_id}`} className="font-medium text-brand-700 hover:underline">{v.company_name}</Link></td>
                        <td><StatusBadge status={v.status} /><div className="text-xs text-slate-500">{date(v.invited_at)}</div></td>
                        <td><StatusBadge status={v.quote_status ?? "not started"} /></td>
                        <td>{v.revision ? `R${v.revision}` : "—"}</td>
                        <td className="text-right">{money(v.total_amount, cur)}</td>
                        <td className="text-xs">{dateTime(v.submitted_at)}</td>
                        <td>{canEdit && ["published", "evaluation"].includes(rfq.status) && <AllowRevision rfqId={rfq.id} vendorId={v.vendor_id} current={v.revision_until} />}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          {canEdit && !["awarded", "closed", "cancelled"].includes(rfq.status) && (
            <Card title="Invite more vendors"><InviteVendors rfqId={rfq.id} candidates={candidates} /></Card>
          )}
          {rfq.visibility === "open" && <p className="text-xs text-slate-500">This RFQ is open: any approved vendor registered for {rfq.category_name} can also submit.</p>}
        </div>
      )}

      {tab === "quotations" && (
        allQuotes.length === 0 ? <Empty title="No quotations submitted yet" hint="Vendors submit through the vendor portal; quotations appear here once submitted." /> : (
          <div className="space-y-4">
            <Card title="Quotation register & validity" bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th>Vendor</th><th>Status</th><th className="text-right">Total</th><th>Delivery</th><th>Validity</th><th>Valid until</th><th>Revisions</th></tr></thead>
                  <tbody>
                    {allQuotes.map((x) => {
                      const expired = x.valid_until && new Date(x.valid_until) < new Date(new Date().toDateString());
                      return (
                        <tr key={x.id}>
                          <td className="font-medium">{x.company_name}</td>
                          <td><StatusBadge status={x.status} /></td>
                          <td className="text-right tabular-nums">{money(x.total_amount, x.currency || cur)}</td>
                          <td>{x.delivery_weeks ? `${Number(x.delivery_weeks)} wks` : "—"}</td>
                          <td className="text-xs">
                            <StatusBadge status={x.validity_status} />
                            <div>Vendor: {x.validity_days_vendor ?? "—"}d{x.validity_days_org ? ` · Ours: ${x.validity_days_org}d` : ""}</div>
                            <ValidityActions rfqId={rfq.id} quote={x} canEdit={canEdit && !["awarded", "closed", "cancelled"].includes(rfq.status)} />
                          </td>
                          <td><Badge tone={expired ? "red" : "gray"}>{date(x.valid_until)}</Badge></td>
                          <td className="text-xs">{revs.filter((r) => r.quotation_id === x.id).map((r) => `R${r.revision}: ${money(r.total_amount, cur)}`).join(" → ") || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card title="Technical comparison" bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th className="sticky left-0 z-10 bg-slate-50">Parameter</th><th>Required</th>{allQuotes.map((x) => <th key={x.id}>{x.company_name}</th>)}</tr></thead>
                  <tbody>
                    {specs.map((sp: any) => (
                      <tr key={sp.id}>
                        <td className="sticky left-0 z-10 bg-white font-medium">{sp.name}{sp.mandatory && <span className="text-rose-600"> *</span>}</td>
                        <td className="text-xs">{sp.required_value || "—"} {sp.unit}</td>
                        {allQuotes.map((x) => {
                          const r = resp(qs, x.id, "spec_id", sp.id);
                          return (
                            <td key={x.id} className="text-xs">
                              <div>{r?.offered_value || "—"}</div>
                              {r?.compliance && <StatusBadge status={r.compliance} />}
                              {r?.remarks && <div className="text-slate-500">{r.remarks}</div>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <Card title={`Commercial comparison (${cur})`} bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th className="sticky left-0 z-10 bg-slate-50">Cost head</th>{allQuotes.map((x) => <th key={x.id} className="text-right">{x.company_name}</th>)}</tr></thead>
                  <tbody>
                    {heads.map((h: any) => {
                      const vals = allQuotes.map((x) => resp(qc, x.id, "cost_head_id", h.id)?.amount).map((v) => (v === null || v === undefined ? null : Number(v)));
                      const nums = vals.filter((v): v is number => v !== null && v > 0);
                      const min = nums.length ? Math.min(...nums) : null;
                      return (
                        <tr key={h.id}>
                          <td className="sticky left-0 z-10 bg-white">{h.name}</td>
                          {vals.map((v, i) => <td key={i} className={clsx("text-right tabular-nums", v !== null && v === min && "font-semibold text-emerald-700")}>{v === null ? <span className="text-amber-600">not quoted</span> : money(v, cur)}</td>)}
                        </tr>
                      );
                    })}
                    <tr className="font-semibold">
                      <td className="sticky left-0 z-10 bg-white">Total quoted</td>
                      {allQuotes.map((x) => <td key={x.id} className="text-right tabular-nums">{money(x.total_amount, cur)}</td>)}
                    </tr>
                    <tr>
                      <td className="sticky left-0 z-10 bg-white text-xs text-slate-500">Evaluated (with loading)</td>
                      {allQuotes.map((x) => <td key={x.id} className="text-right text-xs tabular-nums text-slate-500">{money(result.results.find((r) => r.quotationId === x.id)?.evaluatedTotal, cur)}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>
            <Card title="Terms & conditions comparison" bodyClass="p-0">
              <div className="overflow-x-auto">
                <table className="tbl">
                  <thead><tr><th className="sticky left-0 z-10 bg-slate-50">Clause</th><th>Expected</th>{allQuotes.map((x) => <th key={x.id}>{x.company_name}</th>)}</tr></thead>
                  <tbody>
                    {terms.map((t: any) => (
                      <tr key={t.id}>
                        <td className="sticky left-0 z-10 bg-white"><span className="text-xs text-slate-500">{TERM_CATEGORIES[t.category]} · </span>{t.title}{t.mandatory && <span className="text-rose-600"> *</span>}</td>
                        <td className="text-xs">{t.expected_value} {t.unit}</td>
                        {allQuotes.map((x) => {
                          const r = resp(qtm, x.id, "term_id", t.id);
                          return <td key={x.id} className="text-xs">{r?.response && <StatusBadge status={r.response} />} {r?.value && <span>{r.value} {t.unit}</span>}{r?.remarks && <div className="text-slate-500">{r.remarks}</div>}{!r && "—"}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )
      )}

      {tab === "evaluation" && (
        result.results.length === 0 ? <Empty title="Nothing to evaluate yet" hint="Rankings appear as soon as the first quotation is submitted." /> : (
          <>
          {rfq.evaluation_snapshot && <p className="mb-3 rounded-lg bg-slate-100 p-2 text-xs text-slate-600">Awarded on {dateTime(rfq.awarded_at)} by {rfq.evaluation_snapshot.by}. Figures below are recalculated live (e.g. new quality records); the exact scores at award time are stored in the award snapshot and the CSV export.</p>}
          <EvaluationPanel result={result} rfq={{ id: rfq.id, currency: cur, status: rfq.status }} canEvaluate={can.evaluate(s.role)} locked={["awarded", "closed", "cancelled"].includes(rfq.status)} />
          </>
        )
      )}

      {tab === "award" && (
        <div className="space-y-4">
          {rfq.awarded_quotation_id ? (
            <Card title="Award decision">
              <KV items={[
                ["Awarded to", winnerName],
                ["Awarded on", dateTime(rfq.awarded_at)],
                ["Purchase order", po ? <Link href={`/orders/${po.id}`} className="text-brand-700 hover:underline">{po.po_number}</Link> : "—"],
                ["PO value", money(po?.amount, cur)],
                ["Savings vs budget", rfq.estimated_budget && po ? money(Number(rfq.estimated_budget) - Number(po.amount), cur) : "—"],
              ]} />
              {rfq.award_justification && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">{rfq.award_justification}</p>}
              <p className="mt-3 text-xs text-slate-500">The full evaluation at the time of award (scores, weights, ranks) is stored with this RFQ for future reference.</p>
            </Card>
          ) : !canEdit ? (
            <Empty title="Only buyers and admins can award" />
          ) : result.results.length === 0 ? (
            <Empty title="No quotations to award" />
          ) : !["published", "evaluation"].includes(rfq.status) ? (
            <Empty title="This RFQ cannot be awarded in its current status" />
          ) : (
            <Card title="Award and issue purchase order">
              {rfq.status === "published" && <p className="mb-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Bidding is still open. Awarding now will close bidding.</p>}
              <AwardForm rfq={{ id: rfq.id, currency: cur, required_delivery_date: rfq.required_delivery_date }} options={result.results.map((r) => ({ quotationId: r.quotationId, vendorName: r.vendorName, rank: r.rank, quotedTotal: r.quotedTotal, score: r.score, qualified: r.qualified, deliveryWeeks: r.deliveryWeeks }))} />
            </Card>
          )}
        </div>
      )}

      {tab === "qa" && (
        <Card title="Clarifications, queries & addenda">
          <Messages messages={messages} endpoint={`/api/rfqs/${rfq.id}/messages`} side="org" vendors={invitees.map((v) => ({ id: v.vendor_id, company_name: v.company_name }))} disabled={!canEdit && s.role !== "evaluator"} />
        </Card>
      )}

      {tab === "activity" && (
        <Card title="Activity log" bodyClass="p-0">
          <ul className="divide-y divide-slate-100">
            {logs.map((l) => (
              <li key={l.id} className="flex flex-wrap justify-between gap-2 px-4 py-2 text-sm">
                <span><span className="font-medium">{l.actor_name}</span> <Badge tone={l.actor_type === "vendor" ? "violet" : "gray"}>{l.actor_type}</Badge> <span className="text-slate-600">{l.action.replace(/[._]/g, " ")}</span>
                  {l.details && Object.keys(l.details).length > 0 && <span className="ml-1 text-xs text-slate-400">{JSON.stringify(l.details).slice(0, 140)}</span>}
                </span>
                <span className="text-xs text-slate-400">{dateTime(l.created_at)}</span>
              </li>
            ))}
            {logs.length === 0 && <li className="p-4 text-sm text-slate-500">No activity yet</li>}
          </ul>
        </Card>
      )}
    </>
  );
}
