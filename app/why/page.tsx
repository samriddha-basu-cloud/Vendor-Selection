import Link from "next/link";
import { Fragment } from "react";
import clsx from "clsx";
import { ArrowRight, Check, Minus, CircleDot, Target, Factory, Scale, Wallet, Timer, Eye, Layers, ShieldCheck } from "lucide-react";
import { getOrgSession } from "@/lib/auth";
import { MarketingNav, MarketingFooter, SectionTitle } from "@/components/marketing";

export const dynamic = "force-dynamic";

type Cell = { v: "yes" | "partial" | "no" | "na"; t: string };
const Y = (t: string): Cell => ({ v: "yes", t });
const P = (t: string): Cell => ({ v: "partial", t });
const N = (t: string): Cell => ({ v: "no", t });
const NA = (t: string): Cell => ({ v: "na", t });

const COLS = ["VendorSelect", "SAP Ariba Sourcing", "Coupa Sourcing", "Blue Yonder", "Spreadsheet + email"];

const ROWS: { group: string; rows: { cap: string; cells: Cell[] }[] }[] = [
  {
    group: "Engineered-equipment sourcing",
    rows: [
      { cap: "Equipment-specific spec templates (API / ASME / ASTM / TEMA) out of the box", cells: [Y("21 categories, 130+ types, 200+ parameters"), P("Generic templates you build and maintain"), P("Generic templates you build and maintain"), NA("Not a focus (planning & logistics)"), N("Rebuilt per RFQ")] },
      { cap: "Rule-based scoring of each spec line (≥, ≤, exact, relative, yes/no, compliance)", cells: [Y("Automatic, with evaluator override"), P("Automatic grading for questions plus manual grading"), P("Weighted scoring; AI-assisted setup"), NA("—"), N("Manual formulas")] },
      { cap: "Mandatory items & technical cut-off (two-envelope)", cells: [Y("Disqualifies automatically, reasons listed"), P("Configurable through event rules"), P("Configurable"), NA("—"), N("Manual")] },
      { cap: "P2P cost break-up with weights (design → commissioning)", cells: [Y("12 standard heads, editable, weighted"), P("Line items / cost terms you configure"), P("Line items / cost terms you configure"), NA("—"), P("Manual")] },
      { cap: "Price loading for unquoted heads and T&C deviations", cells: [Y("Built in"), P("Possible through custom formulas / manual work"), P("Possible through custom formulas / manual work"), NA("—"), P("Manual and error-prone")] },
    ],
  },
  {
    group: "Decision science",
    rows: [
      { cap: "Weighted scoring of supplier responses", cells: [Y("Three normalised pillars"), Y("Grading & scoring with weights and team-grader weights"), Y("Weighted section and question scoring"), N("Freight bid analysis only"), P("Manual")] },
      { cap: "AHP pairwise weighting with consistency ratio", cells: [Y("Saaty scale, eigenvector, CR check"), P("Direct weights / importance"), P("Direct weights; AI weight suggestions"), NA("—"), N("—")] },
      { cap: "Multiple ranking methods side by side (QCBS, TOPSIS, L1)", cells: [Y("Always shown together"), P("Scoring plus award optimization scenarios"), P("Scoring plus advanced optimization"), NA("—"), N("—")] },
      { cap: "Explicit tie band with an ordered tie-breaker rule", cells: [Y("Built in and explained"), N("Not a standard feature"), N("Not a standard feature"), NA("—"), N("—")] },
      { cap: "Pareto trade-off map & weight sensitivity", cells: [Y("Shows the weight at which the leader changes"), P("Scenario comparison"), P("Scenario analysis"), P("Scenario simulation (supply chain)"), N("—")] },
      { cap: "Multi-lot / multi-supplier award optimization", cells: [N("Not yet – single award per RFQ"), Y("Optimization scenarios"), Y("Market-leading optimization engine"), P("Transportation award scenarios"), N("—")] },
    ],
  },
  {
    group: "Collaboration & execution",
    rows: [
      { cap: "Supplier portal", cells: [Y("Per-organization portal, multi-buyer login"), Y("Ariba Network"), Y("Coupa Supplier Portal"), Y("Network / supplier collaboration"), N("Email")] },
      { cap: "Quotation validity negotiation (propose / counter / accept)", cells: [Y("Built in, with expiry alerts"), P("Event dates and rules"), P("Event dates and rules"), NA("—"), N("Email")] },
      { cap: "PO tracking for fabricated equipment (drawings → FAT → erection → commissioning)", cells: [Y("Engineered-equipment stages, vendor updates"), P("Generic PO collaboration"), P("Generic PO collaboration"), P("Order and logistics visibility"), N("Spreadsheet")] },
      { cap: "Quality history feeding the next evaluation", cells: [Y("Inspection scores become past performance"), P("Supplier performance modules"), P("Supplier management modules"), NA("—"), N("—")] },
      { cap: "Full source-to-pay (catalogs, invoicing, payments, contracts)", cells: [N("Out of scope by design"), Y("Full S2P suite"), Y("Full spend-management suite"), N("Not a procurement suite"), N("—")] },
      { cap: "Native ERP integration", cells: [P("JSON API; ERP connectors on the roadmap"), Y("Native SAP S/4HANA"), Y("Connectors to major ERPs"), Y("Supply-chain integrations"), N("—")] },
    ],
  },
  {
    group: "Adoption",
    rows: [
      { cap: "Time to the first RFQ", cells: [Y("Same day – catalog pre-loaded"), P("Packaged mid-market deployments marketed at 12–16 weeks¹"), P("Project-based implementation"), NA("—"), Y("Immediate, but no rigour")] },
      { cap: "Cost to start", cells: [Y("Runs on free Vercel + Neon tiers"), P("Enterprise subscription²"), P("Enterprise subscription"), P("Enterprise subscription"), Y("Free")] },
      { cap: "Transparent, explainable scores for auditors", cells: [Y("Every number traced to a line item"), P("Scorecards & reports"), P("Scorecards & reports"), NA("—"), P("Depends on the author")] },
    ],
  },
];

const icon = (c: Cell) =>
  c.v === "yes" ? <Check className="h-4 w-4 text-emerald-600" /> : c.v === "partial" ? <CircleDot className="h-4 w-4 text-amber-500" /> : c.v === "no" ? <Minus className="h-4 w-4 text-rose-500" /> : <Minus className="h-4 w-4 text-slate-300" />;

const DIFF = [
  { icon: <Factory />, t: "Speaks process-plant", d: "Starts from TEMA classes, API 610 material classes, NACE requirements and ASME stamps, not from blank questionnaires." },
  { icon: <Scale />, t: "Decision science built in", d: "AHP weights with a consistency check, three ranking methods, tie bands, a Pareto map and sensitivity in one screen." },
  { icon: <Eye />, t: "Explainable to anyone", d: "A plain-language recommendation shows who won, by how much, why, and what would change the result." },
  { icon: <ShieldCheck />, t: "Commercial discipline", d: "Price loading, mandatory clauses, validity negotiation and justification required for a non-rank-1 award." },
  { icon: <Timer />, t: "Live in an afternoon", d: "Create an organization and send the first RFQ the same day. No integration project needed to get value." },
  { icon: <Wallet />, t: "Low cost of ownership", d: "Open web stack on free hosting tiers; you can scale up when you need to." },
];

export default async function WhyPage() {
  const signedIn = !!(await getOrgSession());
  return (
    <div className="bg-white">
      <div className="relative overflow-hidden bg-slate-950">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(20,163,139,0.3),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(99,102,241,0.25),transparent_50%)]" />
        <MarketingNav signedIn={signedIn} />
        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-12">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-300">Why VendorSelect</div>
          <h1 className="mt-3 max-w-4xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">Built for the hardest buying decision in a process plant</h1>
          <p className="mt-5 max-w-3xl text-base text-slate-300 sm:text-lg">
            Large suites run the whole procure-to-pay cycle for every category a company buys. VendorSelect does one thing in depth: decide which vendor should design, fabricate and commission a piece of engineered equipment, and record why.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { t: "SAP Ariba · Coupa", d: "Broad source-to-pay and spend-management suites: catalogs, contracts, invoicing, supplier networks and optimization for complex multi-lot events." },
              { t: "Blue Yonder", d: "Supply-chain planning, logistics and execution. Its procurement features centre on transportation / freight sourcing and supplier ordering." },
              { t: "VendorSelect", d: "Technical-commercial evaluation of engineered equipment: specs, P2P cost, T&C, explainable ranking and PO tracking to commissioning." },
            ].map((x, i) => (
              <div key={x.t} className={clsx("rounded-2xl p-5 ring-1 ring-inset", i === 2 ? "bg-brand-500/15 ring-brand-400/40" : "bg-white/[0.04] ring-white/10")}>
                <div className="font-semibold text-white">{x.t}</div>
                <p className="mt-1 text-sm text-slate-400">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <SectionTitle eyebrow="What makes it different" title="Six reasons technical buying teams choose VendorSelect" />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {DIFF.map((d) => (
            <div key={d.t} className="rounded-2xl border border-slate-200 p-5">
              <span className="inline-flex rounded-lg bg-brand-50 p-2 text-brand-700 [&>svg]:h-5 [&>svg]:w-5">{d.icon}</span>
              <div className="mt-3 font-semibold text-ink">{d.t}</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{d.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="mx-auto max-w-7xl px-5">
          <SectionTitle eyebrow="Capability comparison" title="Side by side" sub="Based on public product documentation. “Partial” usually means the capability exists in a generic form or needs configuration, custom formulas or services. Check details with each vendor for your edition." />
          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">
            <span className="flex items-center gap-1"><Check className="h-4 w-4 text-emerald-600" /> Built in</span>
            <span className="flex items-center gap-1"><CircleDot className="h-4 w-4 text-amber-500" /> Partial / generic / configurable</span>
            <span className="flex items-center gap-1"><Minus className="h-4 w-4 text-rose-500" /> Not available</span>
            <span className="flex items-center gap-1"><Minus className="h-4 w-4 text-slate-300" /> Not the product's focus</span>
          </div>
          <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[920px] text-sm">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="sticky left-0 z-10 w-48 bg-white sm:w-72 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Capability</th>
                  {COLS.map((c, i) => <th key={c} className={clsx("px-3 py-3 text-left text-xs font-semibold", i === 0 ? "bg-brand-50 text-brand-800" : "text-slate-600")}>{c}</th>)}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((g) => (
                  <Fragment key={g.group}>
                    <tr><td colSpan={COLS.length + 1} className="bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500">{g.group}</td></tr>
                    {g.rows.map((r) => (
                      <tr key={r.cap} className="border-t border-slate-100 align-top">
                        <td className="sticky left-0 z-10 min-w-44 bg-white px-4 py-3 text-xs font-medium text-ink sm:text-sm">{r.cap}</td>
                        {r.cells.map((c, i) => (
                          <td key={i} className={clsx("px-3 py-3", i === 0 && "bg-brand-50/50")}>
                            <div className="flex gap-2"><span className="mt-0.5 shrink-0">{icon(c)}</span>{c.t !== "—" && <span className="text-xs text-slate-600">{c.t}</span>}</div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-slate-500">¹ SAP partner packages for mid-sized companies advertise 12–16 week deployments; third-party guides cite 3–6 months for typical projects. ² Enterprise subscriptions priced by size and modules. Third-party estimates put SAP Ariba at tens of thousands to a few hundred thousand USD a year.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <SectionTitle eyebrow="Honest positioning" title="When to choose what" />
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          <div className="rounded-2xl border-2 border-brand-500 p-6">
            <div className="flex items-center gap-2 font-semibold text-ink"><Target className="h-5 w-5 text-brand-600" /> Choose VendorSelect when</div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {["You buy engineered equipment (exchangers, vessels, columns, pumps, compressors, valves…)", "Technical compliance must be scored line by line, not just priced", "Decisions must be explainable to engineering, finance, legal and auditors", "You need results this month, not after an implementation programme", "You want to keep using your ERP for POs and invoices"].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{t}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 font-semibold text-ink"><Layers className="h-5 w-5 text-slate-500" /> Choose a full S2P suite when</div>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {["You need catalogs, guided buying, invoicing and payments in one platform", "Most spend is indirect or catalog-driven", "You run complex multi-lot, multi-supplier award optimizations", "A global supplier network and deep ERP integration matter more than speed"].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />{t}</li>)}
            </ul>
          </div>
          <div className="rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center gap-2 font-semibold text-ink"><Layers className="h-5 w-5 text-slate-500" /> Use them together</div>
            <p className="mt-3 text-sm text-slate-600">Many plants keep SAP for purchase requisitions, POs and invoices and use a specialised tool for the technical-commercial evaluation. VendorSelect's award snapshot, comparative statement (CSV) and JSON API fit that model.</p>
          </div>
        </div>
        <div className="mt-12 flex flex-col items-center gap-3 rounded-3xl bg-slate-950 px-6 py-10 text-center">
          <div className="text-2xl font-bold text-white">See it on realistic data</div>
          <p className="max-w-xl text-slate-400">Two complete case studies, explorable as a buyer, evaluator, administrator or supplier.</p>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Link href="/case-studies/case1" className="btn-primary px-5 py-3">Case 1 – Refinery exchangers <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/case-studies/case2" className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/10 px-5 py-3 text-sm font-medium text-white ring-1 ring-inset ring-white/20 hover:bg-white/15">Case 2 – Chemical pumps <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
        <div className="mt-10 text-xs text-slate-500">
          <div className="font-semibold text-slate-600">Sources</div>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li><a className="underline" href="https://learning.sap.com/courses/project-monitoring-and-event-administration-within-sap-ariba-guided-sourcing-de/introducing-grading-and-scoring-in-guided-sourcing-events">SAP Learning – Grading and scoring in guided sourcing events</a></li>
            <li><a className="underline" href="https://ai.coupa.com/use-case/sourcing-optimization-supplier-response-scoring-setup-agent/">Coupa – Supplier response scoring setup agent</a> · <a className="underline" href="https://www.coupa.com/products/source-to-contract/advanced-sourcing-optimization/">Coupa – Advanced sourcing optimization</a></li>
            <li><a className="underline" href="https://blueyonder.com/resources/reduce-truckload-cost-by-up-to-12-percent-with-blue-yonder-logistics-procurement">Blue Yonder – Logistics procurement</a> · <a className="underline" href="https://www.businesswire.com/news/home/20260519113371/en/">Blue Yonder ICON 2026 announcements</a></li>
            <li><a className="underline" href="https://www.sap.com/canada/products/spend-management/ariba-snap.html">SAP Ariba Snap for midsize companies</a> · <a className="underline" href="https://www.deloitte.com/content/dam/assets-shared/docs/alliances/sap/2025/mid-market-v.pdf">Deloitte – packaged Ariba for mid-market</a> · <a className="underline" href="https://officeless.mekari.com/blog/sap-procurement-alternative">Mekari – SAP procurement alternatives (third-party estimate)</a></li>
          </ul>
          <p className="mt-2">Product names are trademarks of their respective owners. This comparison reflects publicly available information as of December 2026 and may not cover every edition or add-on.</p>
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
