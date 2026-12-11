import Link from "next/link";
import { notFound } from "next/navigation";
import clsx from "clsx";
import { ArrowRight, CheckCircle2, ClipboardList, Users, Scale, Truck, History, Eye, Building2, Trophy, AlertTriangle } from "lucide-react";
import { q, one, getSetting } from "@/lib/db";
import { runEvaluation } from "@/lib/evaluation";
import { CASE_STUDIES } from "@/lib/case-studies";
import { MarketingNav, MarketingFooter } from "@/components/marketing";
import DemoLogin from "@/components/DemoLogin";
import { BarsChart, TradeoffScatter, DonutChart, LinesChart } from "@/components/charts";
import { Badge, StatusBadge, ScorePill, Progress } from "@/components/ui";
import { money, date, compact, stageLabel, RULE_LABELS, TERM_CATEGORIES, PO_STAGES } from "@/lib/format";
import type { Pillar } from "@/lib/scoring";

export const dynamic = "force-dynamic";

function Step({ n, icon, title, sub, children }: { n: number; icon: React.ReactNode; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-14">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">Step {n}</div>
          <h2 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{title}</h2>
          <p className="mt-1 max-w-3xl text-sm text-slate-600 sm:text-base">{sub}</p>
        </div>
      </div>
      <div className="mt-8">{children}</div>
    </section>
  );
}

const Panel = ({ title, children, className }: { title?: string; children: React.ReactNode; className?: string }) => (
  <div className={clsx("min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5", className)}>
    {title && <div className="mb-3 text-sm font-semibold text-ink">{title}</div>}
    {children}
  </div>
);

export default async function CaseStudy({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const story = CASE_STUDIES[key];
  if (!story) notFound();
  const org = await one("SELECT * FROM organizations WHERE demo_key=$1 AND is_demo", [key]);
  if (!org) {
    return (
      <div className="min-h-screen bg-slate-50">
        <MarketingNav dark={false} />
        <div className="mx-auto max-w-xl px-5 py-24 text-center text-slate-600">The case-study data has not been loaded yet. It is created automatically on the next deployment.</div>
      </div>
    );
  }
  const main = await one("SELECT * FROM rfqs WHERE org_id=$1 AND title=$2", [org.id, story.mainTitle]);
  if (!main) notFound();
  const ev = await runEvaluation(main.id, org.id);
  if (!ev) notFound();
  const { result, bundle } = ev;
  const cur = org.currency;
  const [vendors, quotes, revisions, po, otherRfqs, users, certs, messages] = await Promise.all([
    q(`SELECT v.*, (SELECT AVG(score)::float FROM quality_records qr WHERE qr.vendor_id=v.id) AS quality,
         (SELECT COUNT(*)::int FROM quality_records qr WHERE qr.vendor_id=v.id) AS inspections
       FROM vendors v WHERE v.org_id=$1 ORDER BY v.status, v.company_name`, [org.id]),
    q("SELECT qt.*, v.company_name FROM quotations qt JOIN vendors v ON v.id=qt.vendor_id WHERE qt.rfq_id=$1 AND qt.status <> 'draft' ORDER BY qt.total_amount", [main.id]),
    q("SELECT qr.quotation_id, qr.revision, qr.total_amount FROM quotation_revisions qr JOIN quotations qt ON qt.id=qr.quotation_id WHERE qt.rfq_id=$1 ORDER BY qr.revision", [main.id]),
    one("SELECT p.*, v.company_name FROM purchase_orders p JOIN vendors v ON v.id=p.vendor_id WHERE p.rfq_id=$1", [main.id]),
    q(`SELECT r.*, (SELECT COUNT(*)::int FROM quotations qt WHERE qt.rfq_id=r.id AND qt.status IN ('submitted','awarded','not_awarded')) AS bids,
         (SELECT amount FROM purchase_orders p WHERE p.rfq_id=r.id LIMIT 1) AS po_amount
       FROM rfqs r WHERE r.org_id=$1 ORDER BY r.created_at DESC`, [org.id]),
    q("SELECT name, role FROM users WHERE org_id=$1 ORDER BY id", [org.id]),
    getSetting<string[]>(org.id, "certifications", []),
    q("SELECT * FROM rfq_messages WHERE rfq_id=$1 ORDER BY created_at", [main.id]),
  ]);
  const [events, inspections] = po
    ? await Promise.all([q("SELECT * FROM po_events WHERE po_id=$1 ORDER BY created_at", [po.id]), q("SELECT * FROM quality_records WHERE po_id=$1 ORDER BY inspected_on", [po.id])])
    : [[], []];

  const cfg = result.config;
  const wsum = cfg.main.technical + cfg.main.cost + cfg.main.terms || 1;
  const qualified = result.results.filter((r) => r.qualified);
  const disq = result.results.filter((r) => !r.qualified);
  const awarded = result.results.find((r) => r.quotationId === main.awarded_quotation_id) ?? result.winner;
  const savings = po && main.estimated_budget ? Number(main.estimated_budget) - Number(po.amount) : null;
  const method = cfg.method === "topsis" ? "TOPSIS" : cfg.method === "l1" ? "L1" : "Weighted sum (QCBS)";
  const mandatory = bundle.specs.filter((s: any) => s.mandatory).length;
  const headTotal = bundle.heads.reduce((a: number, h: any) => a + Number(h.weight), 0);
  const termCats = Object.entries(TERM_CATEGORIES).map(([k, label]) => ({ label, n: bundle.terms.filter((t: any) => t.category === k).length, mand: bundle.terms.filter((t: any) => t.category === k && t.mandatory).length }));
  const contrib = qualified.map((r) => ({
    name: r.vendorName.split(" ").slice(0, 2).join(" "),
    Technical: +((r.technical * cfg.main.technical) / wsum).toFixed(2),
    "P2P cost": +((r.cost * cfg.main.cost) / wsum).toFixed(2),
    "Terms & conditions": +((r.terms * cfg.main.terms) / wsum).toFixed(2),
  }));
  const scatter = qualified.map((r) => ({ name: r.vendorName.split(" ")[0], cost: r.evaluatedTotal, technical: r.technical, terms: r.terms, pareto: result.pareto.includes(r.quotationId) }));
  const sensPillar: Pillar = "technical";
  const stIdx = PO_STAGES.findIndex((s) => s.key === po?.status);
  const otherKeys = otherRfqs.filter((r) => r.id !== main.id);
  const personas = [
    { persona: "buyer", title: "Buyer", who: users.find((u) => u.role === "buyer")?.name, d: "Owns the RFQ: wizard, bid comparison, award and PO.", next: `/rfqs/${main.id}?tab=evaluation` },
    { persona: "evaluator", title: "Evaluator", who: users.find((u) => u.role === "evaluator")?.name, d: "Engineer who scores, overrides with reasons and answers clarifications.", next: `/rfqs/${main.id}?tab=evaluation` },
    { persona: "admin", title: "Administrator", who: users.find((u) => u.role === "admin")?.name, d: "Head of procurement: dashboard, catalog, library, users and settings.", next: "/dashboard" },
    { persona: "vendor", title: "Supplier", who: awarded?.vendorName, d: "The winning supplier's portal: its quotation, Q&A and PO progress updates.", next: undefined },
  ];
  const deep = [
    { t: "Dashboard & infographics", next: "/dashboard" },
    { t: "RFQ overview & spec sheet", next: `/rfqs/${main.id}` },
    { t: "Bid comparison sheets", next: `/rfqs/${main.id}?tab=quotations` },
    { t: "Evaluation, ties & sensitivity", next: `/rfqs/${main.id}?tab=evaluation` },
    { t: "Award decision", next: `/rfqs/${main.id}?tab=award` },
    { t: "Clarifications & addenda", next: `/rfqs/${main.id}?tab=qa` },
    { t: "Audit trail of the RFQ", next: `/rfqs/${main.id}?tab=activity` },
    { t: "Purchase order tracking", next: po ? `/orders/${po.id}` : "/orders" },
    { t: "Vendor profile & history", next: awarded ? `/vendors/${awarded.vendorId}` : "/vendors" },
    { t: "History & analytics", next: "/analytics" },
    { t: "RFQ builder (try the wizard)", next: "/rfqs/new" },
    { t: "Equipment catalog & standards", next: "/catalog" },
  ];

  return (
    <div className="bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-slate-950">
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${story.accent} opacity-20`} />
        <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
        <MarketingNav />
        <div className="relative mx-auto max-w-7xl px-5 pb-14 pt-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <Link href="/" className="hover:text-white">Home</Link><span>/</span><span>Case studies</span><span>/</span><span className="text-slate-200">Case {story.number}</span>
          </div>
          <div className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-brand-300">{story.eyebrow}</div>
          <h1 className="mt-2 max-w-4xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">{story.headline}</h1>
          <p className="mt-4 max-w-3xl text-base text-slate-300 sm:text-lg">{story.summary}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            {[org.name, org.industry, org.location, `Currency ${cur}`, `${users.length} users · 4 roles`].filter(Boolean).map((t) => (
              <span key={t} className="chip bg-white/10 text-slate-200 ring-1 ring-inset ring-white/10"><Building2 className="mr-1 h-3 w-3" />{t}</span>
            ))}
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <DemoLogin caseKey={key} persona="buyer" next={`/rfqs/${main.id}?tab=evaluation`} className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-brand-600">
              Open the live evaluation <ArrowRight className="h-4 w-4" />
            </DemoLogin>
            <a href="#explore" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 hover:bg-white/15">
              <Eye className="h-4 w-4" /> Choose a role to explore
            </a>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              ["Bids received", String(quotes.length)],
              ["Qualified", `${qualified.length} of ${result.results.length}`],
              ["Awarded to", awarded?.vendorName.split(" ").slice(0, 2).join(" ") ?? "—"],
              ["PO value", po ? `${cur === "INR" ? "₹" : "$"}${compact(po.amount)}` : "—"],
              [savings !== null ? "Below budget" : "Method", savings !== null ? `${((100 * savings) / Number(main.estimated_budget)).toFixed(1)}%` : method],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/[0.06] p-3 ring-1 ring-inset ring-white/10">
                <div className="text-[11px] uppercase tracking-wider text-slate-400">{k}</div>
                <div className="mt-1 truncate text-lg font-semibold text-white">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Challenge */}
      <section className="mx-auto max-w-7xl px-5 py-14">
        <div className="grid gap-6 lg:grid-cols-3">
          <Panel className="lg:col-span-2" title="The challenge">
            <ul className="space-y-3 text-sm text-slate-700 sm:text-base">
              {story.challenge.map((c) => <li key={c} className="flex gap-3"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />{c}</li>)}
            </ul>
          </Panel>
          <Panel title="Objectives">
            <ul className="space-y-2 text-sm text-slate-700">
              {story.objectives.map((c) => <li key={c} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{c}</li>)}
            </ul>
          </Panel>
        </div>
        <div className="mt-6">
          <div className="mb-3 text-sm font-semibold text-ink">Features shown in this case</div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {story.demonstrates.map((f) => (
              <div key={f.t} className="rounded-xl border border-slate-200 bg-white p-3">
                <div className="text-sm font-semibold text-ink">{f.t}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-200 bg-white">
        <Step n={1} icon={<ClipboardList />} title="What went into the RFQ" sub={`${main.rfq_number}: ${Number(main.quantity)} × ${main.category_name}${main.type_name ? ` (${main.type_name})` : ""}. The wizard pre-filled the specification from the catalog; the buyer set the required values, weights and evaluation rules.`}>
          <div className="grid gap-5 lg:grid-cols-3">
            <Panel title={`Technical specification – ${bundle.specs.length} parameters, ${mandatory} mandatory`} className="lg:col-span-2">
              <div className="-mx-4 overflow-x-auto sm:mx-0">
                <table className="tbl">
                  <thead><tr><th>Parameter</th><th>Required</th><th>Scoring rule</th><th className="text-right">Wt</th><th>Standard</th></tr></thead>
                  <tbody>
                    {bundle.specs.slice(0, 12).map((s: any) => (
                      <tr key={s.id}>
                        <td className="text-xs sm:text-sm">{s.name}{s.mandatory && <span className="ml-1 text-rose-600">*</span>}</td>
                        <td className="whitespace-nowrap text-xs">{s.required_value || "—"} {s.unit}</td>
                        <td className="text-xs text-slate-500">{RULE_LABELS[s.rule]}</td>
                        <td className="text-right text-xs">{s.weight}</td>
                        <td className="text-xs text-slate-500">{s.standard_ref}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {bundle.specs.length > 12 && <div className="mt-2 text-xs text-slate-400">+ {bundle.specs.length - 12} more parameters · * mandatory (failure disqualifies)</div>}
            </Panel>
            <div className="space-y-5">
              <Panel title="Pillar weights">
                <DonutChart height={200} data={[{ name: "Technical", value: cfg.main.technical }, { name: "P2P cost", value: cfg.main.cost }, { name: "T&C", value: cfg.main.terms }]} />
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Method</div><div className="font-semibold">{method}</div></div>
                  <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Technical cut-off</div><div className="font-semibold">{cfg.techThreshold}</div></div>
                  <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Tie band</div><div className="font-semibold">{cfg.tieThreshold} pts</div></div>
                  <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Cost from total price</div><div className="font-semibold">{cfg.costTotalShare}%</div></div>
                </div>
              </Panel>
              <Panel title="Required certifications">
                <div className="flex flex-wrap gap-1.5">{(main.required_certifications || []).map((c: string) => <Badge key={c} tone="blue">{c}</Badge>)}</div>
                <div className="mt-2 text-xs text-slate-500">From the organization's list of {certs.length} certifications.</div>
              </Panel>
            </div>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Panel title={`P2P cost heads – ${bundle.heads.length} heads with weights`}>
              <div className="space-y-2">
                {bundle.heads.map((h: any) => (
                  <div key={h.id} className="flex items-center gap-3 text-xs">
                    <span className="w-44 shrink-0 truncate sm:w-56" title={h.name}>{h.name}</span>
                    <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-indigo-500" style={{ width: `${(100 * Number(h.weight)) / headTotal}%` }} /></div>
                    <span className="w-10 text-right tabular-nums text-slate-500">{((100 * Number(h.weight)) / headTotal).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel title={`Terms & conditions – ${bundle.terms.length} clauses`}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {termCats.map((c) => (
                  <div key={c.label} className="rounded-lg bg-amber-50 p-2 text-center">
                    <div className="text-lg font-semibold text-amber-900">{c.n}</div>
                    <div className="text-[11px] text-amber-800">{c.label}</div>
                    {c.mand > 0 && <div className="text-[10px] text-rose-600">{c.mand} mandatory</div>}
                  </div>
                ))}
              </div>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                {bundle.terms.filter((t: any) => t.mandatory || Number(t.loading_percent) > 0).slice(0, 7).map((t: any) => (
                  <li key={t.id} className="flex justify-between gap-2"><span>{t.title}{t.mandatory && <span className="text-rose-600"> *</span>}</span><span className="shrink-0 text-slate-400">{t.expected_value} {t.unit}{Number(t.loading_percent) > 0 ? ` · ${t.loading_percent}% loading` : ""}</span></li>
                ))}
              </ul>
            </Panel>
          </div>
        </Step>
      </div>

      <Step n={2} icon={<Users />} title="Vendors and their bids" sub="Vendors keep their own profiles, certifications and history in the supplier portal. Each bid answers every specification line, prices every cost head and responds to every clause.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => (
            <div key={v.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold text-ink">{v.company_name}</div>
                  <div className="text-xs text-slate-500">{v.city}, {v.country} · est. {v.year_established}</div>
                </div>
                <StatusBadge status={v.status} />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">{(v.certifications || []).slice(0, 4).map((c: string) => <span key={c} className="chip bg-slate-100 text-[10px] text-slate-600">{c}</span>)}</div>
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500"><span>{v.inspections} past inspection(s)</span><ScorePill value={v.quality} /></div>
            </div>
          ))}
        </div>
        <Panel title="Bid register" className="mt-5">
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="tbl">
              <thead><tr><th>Vendor</th><th className="text-right">Quoted total</th><th>Delivery</th><th>Validity</th><th>Revisions</th></tr></thead>
              <tbody>
                {quotes.map((x) => (
                  <tr key={x.id}>
                    <td className="font-medium">{x.company_name}</td>
                    <td className="text-right tabular-nums">{money(x.total_amount, cur)}</td>
                    <td>{Number(x.delivery_weeks)} wks</td>
                    <td className="text-xs"><StatusBadge status={x.validity_status} /> <span className="text-slate-500">vendor {x.validity_days_vendor}d{x.validity_days_org ? ` · buyer ${x.validity_days_org}d` : ""}</span></td>
                    <td className="text-xs text-slate-500">{revisions.filter((r) => r.quotation_id === x.id).map((r) => `R${r.revision} ${compact(r.total_amount)}`).join(" → ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        {messages.length > 0 && (
          <Panel title="Clarifications & addenda" className="mt-5">
            <div className="space-y-2">
              {messages.map((m) => (
                <div key={m.id} className={clsx("rounded-xl px-3 py-2 text-sm", m.sender_type === "org" ? "ml-6 bg-brand-50 text-brand-900 sm:ml-16" : "mr-6 bg-slate-100 text-slate-800 sm:mr-16")}>
                  <div className="text-[11px] opacity-70">{m.sender_name}{m.sender_type === "org" && !m.vendor_id ? " · addendum to all bidders" : ""}</div>
                  {m.body}
                </div>
              ))}
            </div>
          </Panel>
        )}
      </Step>

      <div className="border-y border-slate-200 bg-white">
        <Step n={3} icon={<Scale />} title="Evaluation and decision support" sub={`Scores are calculated live from the bid data. Method: ${method}. Disqualified bids are listed with the exact reason.`}>
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><Trophy className="h-4 w-4 text-brand-700" /> What the system recommended</div>
            <ul className="space-y-1.5 text-sm text-slate-700">{result.recommendation.map((r, i) => <li key={i} className={i === 0 ? "font-medium text-ink" : ""}>{r}</li>)}</ul>
          </div>
          <Panel className="mt-5" title="Ranking">
            <div className="-mx-4 overflow-x-auto sm:mx-0">
              <table className="tbl">
                <thead><tr><th>Rank</th><th>Vendor</th><th className="text-right">Technical</th><th className="text-right">Cost</th><th className="text-right">T&C</th><th className="text-right">Final</th><th className="text-right">Evaluated cost</th><th>Why</th></tr></thead>
                <tbody>
                  {result.results.map((r) => (
                    <tr key={r.quotationId} className={clsx(!r.qualified && "bg-rose-50/40")}>
                      <td>{r.rank ? <span className={clsx("inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold", r.rank === 1 ? "bg-amber-400 text-white" : "bg-slate-100 text-slate-600")}>{r.rank}</span> : <span className="chip bg-rose-100 text-rose-700">DQ</span>}</td>
                      <td className="font-medium">{r.vendorName}</td>
                      <td className="text-right tabular-nums">{r.technical.toFixed(1)}</td>
                      <td className="text-right tabular-nums">{r.cost.toFixed(1)}</td>
                      <td className="text-right tabular-nums">{r.terms.toFixed(1)}</td>
                      <td className="text-right font-semibold tabular-nums">{r.qualified ? r.score.toFixed(2) : "—"}</td>
                      <td className="whitespace-nowrap text-right text-xs tabular-nums">{money(r.evaluatedTotal, cur)}</td>
                      <td className="min-w-56 text-xs">{[...r.disqualReasons.slice(0, 1).map((d) => ({ d, red: true })), ...r.flags.slice(0, 2).map((d) => ({ d, red: false }))].map((x, i) => <div key={i} className={x.red ? "text-rose-700" : "text-amber-700"}>• {x.d}</div>)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <Panel title="Weighted contribution per pillar"><BarsChart data={contrib} xKey="name" stacked bars={[{ key: "Technical", color: "#0d8a76" }, { key: "P2P cost", color: "#6366f1" }, { key: "Terms & conditions", color: "#f59e0b" }]} yDomain={[0, 100]} /></Panel>
            <Panel title="Trade-off map (green = efficient, not dominated)"><TradeoffScatter points={scatter} currency={cur} /></Panel>
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <Panel title="Ties">
              {result.ties.length ? result.ties.map((t, i) => <p key={i} className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{t.explanation}</p>) : <p className="text-sm text-slate-600">No vendors within the {cfg.tieThreshold}-point tie band.</p>}
            </Panel>
            <Panel title="Method cross-check">
              <table className="tbl"><thead><tr><th>Vendor</th><th className="text-center">Wtd</th><th className="text-center">TOPSIS</th><th className="text-center">L1</th></tr></thead>
                <tbody>{result.methodRanks.filter((m) => m.weighted !== null).map((m) => <tr key={m.quotationId}><td className="text-xs">{m.vendorName.split(" ").slice(0, 2).join(" ")}</td>{[m.weighted, m.topsis, m.l1].map((v, i) => <td key={i} className={clsx("text-center", v === 1 && "font-bold text-brand-700")}>{v}</td>)}</tr>)}</tbody>
              </table>
            </Panel>
            <Panel title="Sensitivity – technical weight">
              {qualified.length > 1 ? (
                <>
                  <LinesChart height={180} data={result.sensitivity[sensPillar]} xKey="weight" lines={qualified.map((r) => ({ key: r.vendorName }))} yDomain={["auto", "auto"]} />
                  {result.stability[sensPillar] && result.winner && <p className="text-xs text-slate-500">{result.winner.vendorName} stays first between {result.stability[sensPillar]!.from}% and {result.stability[sensPillar]!.to}% technical weight.</p>}
                </>
              ) : <p className="text-sm text-slate-500">Needs two or more qualified bids.</p>}
            </Panel>
          </div>
          {disq.length > 0 && (
            <Panel className="mt-5" title="Disqualified bids">
              <ul className="space-y-2 text-sm">{disq.map((r) => <li key={r.quotationId}><b>{r.vendorName}</b>: <span className="text-rose-700">{r.disqualReasons.slice(0, 2).join("; ")}{r.disqualReasons.length > 2 ? ` (+${r.disqualReasons.length - 2} more)` : ""}</span></li>)}</ul>
            </Panel>
          )}
        </Step>
      </div>

      <Step n={4} icon={<Truck />} title="Award and purchase order" sub="Awarding issues a purchase order and freezes a snapshot of the evaluation. Buyer and supplier then post progress at every stage.">
        {po ? (
          <div className="grid gap-5 lg:grid-cols-3">
            <Panel title="Award decision">
              <div className="text-lg font-semibold text-ink">{po.company_name}</div>
              <div className="text-sm text-slate-500">{po.po_number} · {money(po.amount, cur)}</div>
              {main.award_justification && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{main.award_justification}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-50 p-2"><div className="text-slate-500">Budget</div><div className="font-semibold">{money(main.estimated_budget, cur)}</div></div>
                <div className="rounded-lg bg-emerald-50 p-2"><div className="text-emerald-700">Saving</div><div className="font-semibold text-emerald-800">{savings !== null ? money(savings, cur) : "—"}</div></div>
              </div>
            </Panel>
            <Panel title={`Order progress – ${stageLabel(po.status)} (${po.progress}%)`} className="lg:col-span-2">
              <Progress value={po.progress} />
              <div className="mt-3 flex flex-wrap gap-1 text-[11px]">
                {PO_STAGES.map((s, i) => <span key={s.key} className={clsx("rounded-full px-2 py-0.5", i < stIdx ? "bg-brand-100 text-brand-800" : i === stIdx ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400")}>{s.label}</span>)}
              </div>
              <ol className="mt-4 space-y-2 border-l border-slate-200 pl-4">
                {events.map((e) => (
                  <li key={e.id} className="relative text-sm">
                    <span className={clsx("absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full", e.actor_type === "vendor" ? "bg-indigo-500" : "bg-brand-500")} />
                    <span className="font-medium">{stageLabel(e.status)}</span> <span className="text-xs text-slate-400">· {date(e.created_at)} · {e.actor_name}</span>
                    {e.note && <div className="text-xs text-slate-600">{e.note}</div>}
                  </li>
                ))}
              </ol>
              {inspections.length > 0 && (
                <div className="mt-4 rounded-xl border border-slate-200 p-3">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Inspections on this PO</div>
                  {inspections.map((r) => (
                    <div key={r.id} className="flex items-start justify-between gap-2 py-1 text-sm">
                      <span><b>{r.inspection_type}</b> <StatusBadge status={r.result} /> <span className="text-xs text-slate-500">{date(r.inspected_on)} · {r.ncr_count} NCR</span><div className="text-xs text-slate-600">{r.remarks}</div></span>
                      <ScorePill value={Number(r.score)} />
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          </div>
        ) : <p className="text-slate-500">Not awarded yet.</p>}
      </Step>

      <div className="border-t border-slate-200 bg-white">
        <Step n={5} icon={<History />} title="The rest of the workspace" sub="Every RFQ, quotation, award and inspection stays on record, so the next evaluation starts with benchmarks and vendor history.">
          <div className="grid gap-5 lg:grid-cols-3">
            <Panel title={`Other RFQs in ${org.name}`} className="lg:col-span-2">
              <div className="-mx-4 overflow-x-auto sm:mx-0">
                <table className="tbl">
                  <thead><tr><th>RFQ</th><th>Equipment</th><th>Method</th><th>Status</th><th className="text-right">Bids</th><th className="text-right">PO</th></tr></thead>
                  <tbody>
                    {otherKeys.map((r) => (
                      <tr key={r.id}>
                        <td className="text-sm">{r.title}<div className="text-xs text-slate-400">{r.rfq_number}</div></td>
                        <td className="text-xs">{r.category_name}</td>
                        <td className="text-xs uppercase">{r.method}</td>
                        <td><StatusBadge status={r.status} /></td>
                        <td className="text-right">{r.bids}</td>
                        <td className="whitespace-nowrap text-right text-xs">{money(r.po_amount, cur)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
            <Panel title="Key takeaways">
              <ul className="space-y-3 text-sm text-slate-700">{story.takeaways.map((t) => <li key={t} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{t}</li>)}</ul>
            </Panel>
          </div>
        </Step>
      </div>

      {/* Explore */}
      <section id="explore" className="bg-slate-950 py-16">
        <div className="mx-auto max-w-7xl px-5">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-300">Explore it live</div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">Step into the application – read-only</h2>
          <p className="mt-2 max-w-3xl text-slate-400">Choose a role. You'll be signed in to {org.name} with that role's view. Every screen, chart and record is real; saving is disabled.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {personas.map((p) => (
              <div key={p.persona} className="flex flex-col rounded-2xl bg-white/[0.05] p-5 ring-1 ring-white/10">
                <div className="text-xs font-semibold uppercase tracking-wider text-brand-300">{p.title}</div>
                <div className="mt-1 font-semibold text-white">{p.who}</div>
                <p className="mt-1 flex-1 text-sm text-slate-400">{p.d}</p>
                <DemoLogin caseKey={key} persona={p.persona} next={p.next} vendorId={p.persona === "vendor" ? awarded?.vendorId : undefined} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-slate-900 transition hover:bg-slate-100">
                  Explore as {p.title.toLowerCase()} <ArrowRight className="h-4 w-4" />
                </DemoLogin>
              </div>
            ))}
          </div>
          <div className="mt-10 rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/10">
            <div className="text-sm font-semibold text-white">Jump straight to a feature (opens as buyer)</div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {deep.map((d) => (
                <DemoLogin key={d.t} caseKey={key} persona="buyer" next={d.next} className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-left text-sm text-slate-200 ring-1 ring-inset ring-white/10 transition hover:bg-white/10">
                  {d.t} <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                </DemoLogin>
              ))}
            </div>
          </div>
          <div className="mt-8 flex flex-wrap gap-3 text-sm">
            <Link href={key === "case1" ? "/case-studies/case2" : "/case-studies/case1"} className="text-brand-300 hover:text-white">→ Read case study {key === "case1" ? 2 : 1}</Link>
            <Link href="/why" className="text-brand-300 hover:text-white">→ How VendorSelect compares</Link>
            <Link href="/signup" className="text-brand-300 hover:text-white">→ Create your own organization</Link>
          </div>
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
