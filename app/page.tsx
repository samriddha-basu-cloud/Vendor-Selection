import Link from "next/link";
import {
  ArrowRight, Building2, Factory, ShieldCheck, Scale, LineChart, Truck, FileSpreadsheet, GitCompare, Timer, Users, CheckCircle2, Layers, Gauge, ClipboardList, Handshake,
} from "lucide-react";
import { getOrgSession } from "@/lib/auth";
import { MarketingNav, MarketingFooter, SectionTitle } from "@/components/marketing";

export const dynamic = "force-dynamic";

const STEPS = [
  { icon: <ClipboardList />, t: "Define", d: "Pick the equipment and type – the API/ASME/TEMA spec sheet, cost heads and T&C clauses pre-fill. Set weights directly or with AHP." },
  { icon: <Users />, t: "Invite", d: "Invite approved vendors or open the RFQ to everyone registered for that equipment category." },
  { icon: <FileSpreadsheet />, t: "Quote", d: "Suppliers answer each spec, price each P2P cost head, respond to every clause and negotiate quotation validity." },
  { icon: <Scale />, t: "Evaluate", d: "Automatic technical, cost and T&C scores; disqualifications, ties, Pareto trade-offs and weight sensitivity explained." },
  { icon: <Truck />, t: "Award & track", d: "Award with justification, issue the PO and follow it through fabrication, FAT, dispatch, erection and commissioning." },
];

const FEATURES = [
  { icon: <Factory />, t: "Process-industry catalog", d: "21 equipment categories, 130+ types and 200+ parameters with units, rules and governing standards – fully editable per organization." },
  { icon: <Scale />, t: "AHP weighting", d: "Pairwise comparison on the Saaty scale with principal-eigenvector weights and a consistency-ratio check." },
  { icon: <Gauge />, t: "Three pillars, three methods", d: "Technical, P2P cost and terms scored 0–100 and ranked by weighted sum (QCBS), TOPSIS or L1 – all shown side by side." },
  { icon: <GitCompare />, t: "Ties & trade-offs", d: "Tie bands with your tie-breaker order, efficient-bid (Pareto) map and the exact weight at which the leader would change." },
  { icon: <ShieldCheck />, t: "Commercial discipline", d: "Mandatory items, technical cut-off, price loading for unquoted heads and deviations, evaluator overrides with reasons." },
  { icon: <Handshake />, t: "Supplier collaboration", d: "Dedicated supplier portal, clarifications and addenda, revisions / BAFO rounds, validity negotiation and PO updates." },
  { icon: <LineChart />, t: "Institutional memory", d: "Price history, award benchmarks, vendor league tables, NCRs and on-time delivery – feeding the next evaluation." },
  { icon: <Layers />, t: "Multi-organization", d: "Separate workspaces with their own admin, roles (admin, buyer, evaluator, viewer), suppliers and audit trail." },
];

export default async function Home() {
  const signedIn = !!(await getOrgSession());
  return (
    <div className="bg-white">
      <div className="relative overflow-hidden bg-slate-950">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(20,163,139,0.35),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(99,102,241,0.25),transparent_50%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
        <MarketingNav signedIn={signedIn} />
        <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:pt-16 lg:grid-cols-2 lg:pb-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-200 ring-1 ring-inset ring-white/15">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> Built for chemical, petrochemical & refinery procurement
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Choose the right vendor for every exchanger, pump and vessel – and prove why.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              VendorSelect turns engineering specs, P2P cost break-ups and contract terms into a transparent, defensible ranking – then tracks the purchase order all the way to commissioning.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/case-studies/case1" className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-900/40 transition hover:bg-brand-600">
                Explore a live case study <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href={signedIn ? "/dashboard" : "/signup"} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/20 transition hover:bg-white/15">
                {signedIn ? "Open your dashboard" : "Create your organization"}
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
              {["API · ASME · ASTM · TEMA templates", "AHP + TOPSIS + QCBS", "Free-tier deployable"].map((t) => (
                <span key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-brand-400" /> {t}</span>
              ))}
            </div>
          </div>
          {/* Product preview */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-3xl bg-gradient-to-br from-brand-500/20 to-indigo-500/20 blur-2xl" />
            <div className="relative rounded-2xl bg-white/[0.04] p-2 ring-1 ring-white/10 backdrop-blur">
              <div className="rounded-xl bg-white p-4 shadow-2xl sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Case study 1 · Evaluation</div>
                    <div className="mt-0.5 text-sm font-semibold text-ink">Crude preheat exchangers E-101 A/B</div>
                  </div>
                  <span className="chip bg-emerald-100 text-emerald-800">QCBS</span>
                </div>
                <div className="mt-4 space-y-3">
                  {[
                    { n: "Godavari Heat Transfer", s: 94.8, t: 98, c: 89, k: 99, r: 1, note: "Rank 1 by tie-breaker (technical)" },
                    { n: "Konkan Process Equipment", s: 95.3, t: 91, c: 100, k: 95, r: 2, note: "Within 2-pt tie band" },
                    { n: "Gulf Thermal Systems", s: 90.8, t: 100, c: 78, k: 98, r: 3, note: "Spares price-loaded" },
                  ].map((v) => (
                    <div key={v.n} className="rounded-lg border border-slate-100 p-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${v.r === 1 ? "bg-amber-400 text-white" : "bg-slate-100 text-slate-600"}`}>{v.r}</span>
                          <span className="truncate font-medium text-ink">{v.n}</span>
                        </span>
                        <span className="font-semibold tabular-nums text-ink">{v.s}</span>
                      </div>
                      <div className="mt-2 flex h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="bg-brand-500" style={{ width: `${v.t * 0.45}%` }} />
                        <div className="bg-indigo-500" style={{ width: `${v.c * 0.4}%` }} />
                        <div className="bg-amber-400" style={{ width: `${v.k * 0.15}%` }} />
                      </div>
                      <div className="mt-1.5 text-[11px] text-slate-500">{v.note}</div>
                    </div>
                  ))}
                  <div className="rounded-lg bg-rose-50 px-2.5 py-2 text-[11px] text-rose-700">2 bids disqualified: mandatory design pressure not met · technical score below 75 cut-off</div>
                </div>
                <div className="mt-3 flex gap-3 text-[10px] text-slate-500">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-brand-500" />Technical 45%</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-indigo-500" />P2P cost 40%</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-400" />T&C 15%</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Portals */}
      <section className="relative z-10 mx-auto -mt-12 max-w-7xl px-5">
        <div className="grid gap-4 md:grid-cols-2">
          <Link href={signedIn ? "/dashboard" : "/login"} className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 transition hover:-translate-y-0.5 hover:border-brand-300">
            <div className="flex items-start gap-4">
              <span className="rounded-xl bg-brand-50 p-3 text-brand-700"><Building2 className="h-6 w-6" /></span>
              <div className="flex-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">For your organization</div>
                <div className="mt-1 text-xl font-semibold text-ink">Procurement portal</div>
                <p className="mt-1 text-sm text-slate-500">Buyers, engineers, evaluators and approvers: build RFQs, compare bids, award and track orders.</p>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <span className="inline-flex items-center gap-1 font-medium text-brand-700">{signedIn ? "Open dashboard" : "Sign in"} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></span>
                  {!signedIn && <span className="text-slate-400">or create a new organization</span>}
                </div>
              </div>
            </div>
          </Link>
          <Link href="/vendor" className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 transition hover:-translate-y-0.5 hover:border-indigo-300">
            <div className="flex items-start gap-4">
              <span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><Handshake className="h-6 w-6" /></span>
              <div className="flex-1">
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700">For suppliers</div>
                <div className="mt-1 text-xl font-semibold text-ink">Supplier portal</div>
                <p className="mt-1 text-sm text-slate-500">Register with a buyer, keep certifications current, answer RFQs, negotiate validity and update order progress.</p>
                <div className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-indigo-700">Go to supplier portal <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></div>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <SectionTitle center eyebrow="How it works" title="From data sheet to commissioned equipment" sub="One structured flow replaces the spreadsheet, the email threads and the comparative statement nobody can reproduce." />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.t} className="relative rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm ring-1 ring-slate-200 [&>svg]:h-5 [&>svg]:w-5">{s.icon}</span>
                <span className="text-xs font-semibold text-slate-400">STEP {i + 1}</span>
              </div>
              <div className="mt-3 font-semibold text-ink">{s.t}</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Methodology */}
      <section className="bg-slate-50 py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <SectionTitle eyebrow="Evaluation model" title="Three pillars, normalised and weighted" sub="Every bid gets a 0–100 score on each pillar. Weights come from your priorities – typed in or derived with AHP – and every number can be traced back to a line item." />
            <div className="mt-6 flex flex-wrap gap-2">
              {["Weighted sum (QCBS)", "TOPSIS", "L1 lowest evaluated cost", "AHP + consistency ratio", "Two-envelope cut-off", "Tie band", "Pareto", "Sensitivity"].map((t) => (
                <span key={t} className="chip bg-white text-slate-700 ring-1 ring-slate-200">{t}</span>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-3">
            {[
              { c: "border-brand-500", t: "Technical", items: ["Spec compliance (≥, ≤, exact, relative, yes/no, compliance)", "Required certifications", "Past quality & NCR history", "Mandatory items disqualify"] },
              { c: "border-indigo-500", t: "P2P cost", items: ["Design, material, fabrication", "Testing, TPI, painting", "Shifting to site, erection, commissioning", "Price loading for gaps & deviations"] },
              { c: "border-amber-400", t: "Terms & conditions", items: ["General & commercial", "Legal: law, jurisdiction, arbitration, liability", "HSE & statutory approvals", "Numeric terms: warranty, credit, LD cap"] },
            ].map((p) => (
              <div key={p.t} className={`rounded-2xl border-t-4 bg-white p-5 shadow-sm ${p.c}`}>
                <div className="font-semibold text-ink">{p.t}</div>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {p.items.map((i) => <li key={i} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />{i}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <SectionTitle center eyebrow="Capabilities" title="Everything a technical buying team needs" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => (
            <div key={f.t} className="rounded-2xl border border-slate-200 p-5 transition hover:border-brand-300 hover:shadow-md">
              <span className="inline-flex rounded-lg bg-brand-50 p-2 text-brand-700 [&>svg]:h-5 [&>svg]:w-5">{f.icon}</span>
              <div className="mt-3 font-semibold text-ink">{f.t}</div>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Case studies */}
      <section className="bg-slate-950 py-20">
        <div className="mx-auto max-w-7xl px-5">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-300">Live case studies</div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">See it working on real-looking data</h2>
            <p className="mt-3 text-slate-400">Two fictional organizations with complete histories. Read the story, then step into the live application as a buyer, evaluator, viewer or supplier – read-only.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {[
              { href: "/case-studies/case1", tag: "Case 1 · Refinery · INR", t: "Kaveri Refining & Petrochemicals", d: "Crude preheat exchangers for a turnaround: 5 bids, QCBS weighting, a tie settled by the technical tie-breaker, a mandatory failure, a technical cut-off, price loading, BAFO revision and a PO in fabrication.", chips: ["Weighted sum", "Tie-breaker", "Price loading", "Validity counter"] },
              { href: "/case-studies/case2", tag: "Case 2 · Specialty chemicals · USD", t: "Meridian Specialty Chemicals", d: "API 610 BB2 reactor feed pumps on an open RFQ: TOPSIS ranking, a bid disqualified on a mandatory seal plan, legal deviations, an FAT failure → NCR → re-test, and commissioning.", chips: ["TOPSIS", "Open RFQ", "Quality loop", "L1 cross-check"] },
            ].map((c) => (
              <Link key={c.href} href={c.href} className="group rounded-2xl bg-white/[0.04] p-6 ring-1 ring-white/10 transition hover:bg-white/[0.07]">
                <div className="text-xs font-medium text-brand-300">{c.tag}</div>
                <div className="mt-2 text-xl font-semibold text-white">{c.t}</div>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{c.d}</p>
                <div className="mt-4 flex flex-wrap gap-2">{c.chips.map((x) => <span key={x} className="chip bg-white/10 text-slate-200">{x}</span>)}</div>
                <div className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-white">Open case study <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" /></div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Comparison teaser */}
      <section className="mx-auto max-w-7xl px-5 py-20">
        <div className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-gradient-to-br from-brand-50 to-white p-8 sm:p-10 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">How it compares</div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">Focused where large suites are generic</h2>
            <p className="mt-2 text-slate-600">SAP Ariba, Coupa and similar suites cover the whole source-to-pay chain. Blue Yonder focuses on supply-chain planning and logistics. VendorSelect goes deep on one decision: which vendor should build this piece of equipment, and why.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
            <Link href="/why" className="btn-primary justify-center py-3">See the comparison <ArrowRight className="h-4 w-4" /></Link>
            <span className="flex items-center justify-center gap-1.5 text-xs text-slate-500"><Timer className="h-3.5 w-3.5" /> First RFQ the same day</span>
          </div>
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}
