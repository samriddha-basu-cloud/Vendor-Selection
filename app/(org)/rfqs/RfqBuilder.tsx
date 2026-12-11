"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { ArrowDown, ArrowUp, Plus, Trash2, Check, Info } from "lucide-react";
import { api, Alert, Field } from "@/components/client";
import WeightEditor from "@/components/WeightEditor";
import { RULE_LABELS, TERM_CATEGORIES, TERM_TYPE_LABELS, money } from "@/lib/format";

type Spec = { key: string; name: string; unit: string; data_type: string; options: string[]; rule: string; required_value: string; weight: number; mandatory: boolean; standard_ref: string };
type Head = { key: string; name: string; description: string; weight: number };
type Term = { key: string; category: string; title: string; description: string; expected_value: string; response_type: string; unit: string; weight: number; mandatory: boolean; loading_percent: number };

export interface BuilderProps {
  categories: any[];
  types: any[];
  specTemplates: any[];
  headTemplates: any[];
  termTemplates: any[];
  certifications: string[];
  vendors: any[];
  defaults: { main: any; techSub: any };
  currency: string;
  benchmarks: Record<number, { n: number; avg: number; min: number; max: number }>;
  existing?: any;
}

const uid = () => Math.random().toString(36).slice(2, 10);
const STEPS = ["Basics", "Technical", "P2P cost", "Terms", "Evaluation", "Vendors"];
const BREAKERS: Record<string, string> = { technical: "Higher technical score", cost: "Lower evaluated cost", terms: "Better T&C score", performance: "Better past quality", delivery: "Shorter delivery" };

function toLocalInput(v?: string | null) {
  if (!v) return "";
  const d = new Date(v);
  if (isNaN(d.getTime())) return "";
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16);
}

export default function RfqBuilder(p: BuilderProps) {
  const router = useRouter();
  const ex = p.existing;
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [basics, setBasics] = useState({
    title: ex?.rfq.title ?? "",
    description: ex?.rfq.description ?? "",
    category_id: ex?.rfq.category_id ? String(ex.rfq.category_id) : "",
    type_id: ex?.rfq.type_id ? String(ex.rfq.type_id) : "",
    quantity: ex?.rfq.quantity ?? 1,
    unit: ex?.rfq.unit ?? "Nos",
    plant_location: ex?.rfq.plant_location ?? "",
    delivery_location: ex?.rfq.delivery_location ?? "",
    incoterm: ex?.rfq.incoterm ?? "FOR site (DAP)",
    currency: ex?.rfq.currency ?? p.currency,
    estimated_budget: ex?.rfq.estimated_budget ?? "",
    required_delivery_date: ex?.rfq.required_delivery_date ? String(ex.rfq.required_delivery_date).slice(0, 10) : "",
    bid_due_date: toLocalInput(ex?.rfq.bid_due_date),
    validity_days: ex?.rfq.validity_days ?? 90,
    visibility: ex?.rfq.visibility ?? "invited",
    disclose_weights: ex?.rfq.disclose_weights ?? false,
  });
  const [specs, setSpecs] = useState<Spec[]>(
    ex?.specs.map((s: any) => ({ key: uid(), name: s.name, unit: s.unit ?? "", data_type: s.data_type, options: s.options ?? [], rule: s.rule, required_value: s.required_value ?? "", weight: Number(s.weight), mandatory: s.mandatory, standard_ref: s.standard_ref ?? "" })) ?? []
  );
  const [specsTouched, setSpecsTouched] = useState(!!ex);
  const [requiredCerts, setRequiredCerts] = useState<string[]>(ex?.rfq.required_certifications ?? []);
  const [heads, setHeads] = useState<Head[]>(
    ex?.heads.map((h: any) => ({ key: uid(), name: h.name, description: h.description ?? "", weight: Number(h.weight) })) ??
      p.headTemplates.map((h) => ({ key: uid(), name: h.name, description: h.description ?? "", weight: Number(h.default_weight) }))
  );
  const [terms, setTerms] = useState<Term[]>(
    ex?.terms.map((t: any) => ({ key: uid(), category: t.category, title: t.title, description: t.description ?? "", expected_value: t.expected_value ?? "", response_type: t.response_type, unit: t.unit ?? "", weight: Number(t.weight), mandatory: t.mandatory, loading_percent: Number(t.loading_percent) })) ??
      p.termTemplates.map((t) => ({ key: uid(), category: t.category, title: t.title, description: t.description ?? "", expected_value: t.expected_value ?? "", response_type: t.response_type, unit: t.unit ?? "", weight: Number(t.weight), mandatory: t.mandatory, loading_percent: Number(t.loading_percent) }))
  );
  const w = ex?.rfq.weights ?? {};
  const [evalCfg, setEvalCfg] = useState({
    main: { ...p.defaults.main, ...(w.main || {}) },
    techSub: { ...p.defaults.techSub, ...(w.techSub || {}) },
    costTotalShare: w.costTotalShare ?? 30,
    method: ex?.rfq.method ?? "weighted",
    tech_threshold: ex?.rfq.tech_threshold ?? 60,
    tie_threshold: ex?.rfq.tie_threshold ?? 2,
    tie_breakers: (ex?.rfq.tie_breakers as string[]) ?? ["technical", "cost", "terms", "performance", "delivery"],
    strict_mandatory: ex?.rfq.strict_mandatory ?? true,
    exclude_expired: ex?.rfq.exclude_expired ?? false,
  });
  const [invited, setInvited] = useState<number[]>(ex?.invited ?? []);
  const [vendorFilter, setVendorFilter] = useState(true);

  const catId = Number(basics.category_id) || null;
  const typeId = Number(basics.type_id) || null;
  const catTypes = p.types.filter((t) => t.category_id === catId);
  const category = p.categories.find((c) => c.id === catId);
  const bench = catId ? p.benchmarks[catId] : undefined;

  function loadTemplate(cid: number | null, tid: number | null) {
    const rows = p.specTemplates.filter((s) => s.category_id === cid && (!s.type_id || s.type_id === tid));
    setSpecs(rows.map((s) => ({ key: uid(), name: s.name, unit: s.unit ?? "", data_type: s.data_type, options: s.options ?? [], rule: s.rule, required_value: s.default_value ?? "", weight: Number(s.weight), mandatory: s.mandatory, standard_ref: s.standard_ref ?? "" })));
    setSpecsTouched(false);
  }
  useEffect(() => {
    if (!specsTouched) loadTemplate(catId, typeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catId, typeId]);

  const sortedVendors = useMemo(() => {
    const list = vendorFilter && catId ? p.vendors.filter((v) => (v.categories || []).map(Number).includes(catId)) : p.vendors;
    return list;
  }, [p.vendors, vendorFilter, catId]);

  const upd = <T,>(arr: T[], set: (x: T[]) => void, i: number, patch: Partial<T>) => set(arr.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const move = <T,>(arr: T[], set: (x: T[]) => void, i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= arr.length) return;
    const c = [...arr];
    [c[i], c[j]] = [c[j], c[i]];
    set(c);
  };

  const missingForPublish = [
    !basics.title && "Title",
    !catId && "Equipment category",
    specs.length === 0 && "At least one technical parameter",
    heads.length === 0 && "At least one cost head",
    !basics.bid_due_date && "Bid due date",
    basics.visibility === "invited" && invited.length === 0 && "At least one invited vendor",
  ].filter(Boolean) as string[];

  async function save(publish: boolean) {
    setBusy(true);
    setError(null);
    try {
      const payload = {
        ...basics,
        category_id: catId,
        type_id: typeId,
        bid_due_date: basics.bid_due_date ? new Date(basics.bid_due_date).toISOString() : null,
        specs: specs.map(({ key, ...s }) => s),
        heads: heads.map(({ key, ...h }) => h),
        terms: terms.map(({ key, ...t }) => t),
        required_certifications: requiredCerts,
        weights: { main: evalCfg.main, techSub: evalCfg.techSub, costTotalShare: evalCfg.costTotalShare },
        method: evalCfg.method,
        tech_threshold: evalCfg.tech_threshold,
        tie_threshold: evalCfg.tie_threshold,
        tie_breakers: evalCfg.tie_breakers,
        strict_mandatory: evalCfg.strict_mandatory,
        exclude_expired: evalCfg.exclude_expired,
        vendors: invited,
        publish,
      };
      const res = ex ? await api(`/api/rfqs/${ex.rfq.id}`, "PUT", payload) : await api("/api/rfqs", "POST", payload);
      router.push(`/rfqs/${res.id}`);
      router.refresh();
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  }

  const headTotal = heads.reduce((a, h) => a + (Number(h.weight) || 0), 0);
  const specTotal = specs.reduce((a, s) => a + (Number(s.weight) || 0), 0);

  return (
    <div className="pb-24">
      {/* Stepper */}
      <div className="no-print -mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <ol className="flex min-w-max gap-2">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" onClick={() => setStep(i)} className={clsx("flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm", i === step ? "border-brand-600 bg-brand-600 text-white" : i < step ? "border-brand-200 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-500")}>
                <span className={clsx("flex h-5 w-5 items-center justify-center rounded-full text-xs", i === step ? "bg-white/20" : "bg-slate-100")}>{i < step ? <Check className="h-3 w-3" /> : i + 1}</span>
                {s}
              </button>
            </li>
          ))}
        </ol>
      </div>

      {step === 0 && (
        <div className="card space-y-4 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="RFQ title *" className="sm:col-span-2">
              <input className="input" value={basics.title} onChange={(e) => setBasics({ ...basics, title: e.target.value })} placeholder="e.g. Crude preheat exchanger E-101 A/B" />
            </Field>
            <Field label="Equipment category *">
              <select className="input" value={basics.category_id} onChange={(e) => { setBasics({ ...basics, category_id: e.target.value, type_id: "" }); setSpecsTouched(false); }}>
                <option value="">Select equipment…</option>
                {p.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
            <Field label="Equipment type">
              <select className="input" value={basics.type_id} onChange={(e) => setBasics({ ...basics, type_id: e.target.value })} disabled={!catId}>
                <option value="">Any / not specified</option>
                {catTypes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            {category && (
              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:col-span-2">
                <span className="font-medium">Applicable standards:</span> {(category.standards || []).join(", ") || "—"}
                {bench && bench.n > 0 && (
                  <div className="mt-1"><span className="font-medium">Price history for this category:</span> {bench.n} past award(s), average {money(bench.avg, basics.currency)} (range {money(bench.min, basics.currency)} – {money(bench.max, basics.currency)})</div>
                )}
              </div>
            )}
            <Field label="Quantity">
              <div className="flex gap-2">
                <input className="input" type="number" min={0} step="any" value={basics.quantity} onChange={(e) => setBasics({ ...basics, quantity: e.target.value })} />
                <input className="input w-24" value={basics.unit} onChange={(e) => setBasics({ ...basics, unit: e.target.value })} />
              </div>
            </Field>
            <Field label="Currency">
              <select className="input" value={basics.currency} onChange={(e) => setBasics({ ...basics, currency: e.target.value })}>
                {["INR", "USD", "EUR", "GBP", "AED", "SAR", "SGD", "JPY", "CNY"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Plant / project">
              <input className="input" value={basics.plant_location} onChange={(e) => setBasics({ ...basics, plant_location: e.target.value })} placeholder="e.g. Jamnagar Refinery – CDU revamp" />
            </Field>
            <Field label="Delivery location">
              <input className="input" value={basics.delivery_location} onChange={(e) => setBasics({ ...basics, delivery_location: e.target.value })} />
            </Field>
            <Field label="Incoterm / price basis">
              <input className="input" list="incoterms" value={basics.incoterm} onChange={(e) => setBasics({ ...basics, incoterm: e.target.value })} />
              <datalist id="incoterms">{["FOR site (DAP)", "EXW", "FCA", "FOB", "CIF", "CIP", "DAP", "DDP"].map((x) => <option key={x} value={x} />)}</datalist>
            </Field>
            <Field label="Estimated budget (optional)" hint="Used for savings analytics; never shown to vendors.">
              <input className="input" type="number" min={0} step="any" value={basics.estimated_budget} onChange={(e) => setBasics({ ...basics, estimated_budget: e.target.value })} />
            </Field>
            <Field label="Bid due date & time *">
              <input className="input" type="datetime-local" value={basics.bid_due_date} onChange={(e) => setBasics({ ...basics, bid_due_date: e.target.value })} />
            </Field>
            <Field label="Required delivery date">
              <input className="input" type="date" value={basics.required_delivery_date} onChange={(e) => setBasics({ ...basics, required_delivery_date: e.target.value })} />
            </Field>
            <Field label="Requested quotation validity (days)" hint="Vendors may propose a different validity; you can accept or counter.">
              <input className="input" type="number" min={1} value={basics.validity_days} onChange={(e) => setBasics({ ...basics, validity_days: e.target.value })} />
            </Field>
            <Field label="Description / scope of supply" className="sm:col-span-2">
              <textarea className="input" rows={4} value={basics.description} onChange={(e) => setBasics({ ...basics, description: e.target.value })} placeholder="Scope, service, process conditions, battery limits, exclusions, attached data sheet references…" />
            </Field>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-ink">Technical specification ({specs.length} parameters · weights total {specTotal})</div>
                <div className="text-xs text-slate-500">Pre-filled from the {category?.name ?? "category"} template. Set required values, weights and mandatory items.</div>
              </div>
              <div className="flex gap-2">
                {catId && <button type="button" className="btn-secondary btn-sm" onClick={() => loadTemplate(catId, typeId)}>Reload template</button>}
                <button type="button" className="btn-secondary btn-sm" onClick={() => { setSpecsTouched(true); setSpecs([...specs, { key: uid(), name: "", unit: "", data_type: "number", options: [], rule: "min", required_value: "", weight: 5, mandatory: false, standard_ref: "" }]); }}>
                  <Plus className="h-3.5 w-3.5" /> Add parameter
                </button>
              </div>
            </div>
            <div className="space-y-2">
              {specs.map((s, i) => (
                <div key={s.key} className="rounded-lg border border-slate-200 p-3">
                  <div className="grid gap-2 sm:grid-cols-12">
                    <Field label="Parameter" className="sm:col-span-4">
                      <input className="input-sm" value={s.name} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { name: e.target.value }); }} />
                    </Field>
                    <Field label="Unit" className="sm:col-span-1">
                      <input className="input-sm" value={s.unit} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { unit: e.target.value }); }} />
                    </Field>
                    <Field label="Required value" className="sm:col-span-2">
                      {s.data_type === "select" && s.options.length ? (
                        <select className="input-sm" value={s.required_value} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { required_value: e.target.value }); }}>
                          <option value="">—</option>
                          {s.options.map((o) => <option key={o}>{o}</option>)}
                        </select>
                      ) : s.data_type === "boolean" ? (
                        <select className="input-sm" value={s.required_value} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { required_value: e.target.value }); }}>
                          <option value="Yes">Yes – required</option>
                          <option value="No">Not required</option>
                        </select>
                      ) : (
                        <input className="input-sm" value={s.required_value} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { required_value: e.target.value }); }} />
                      )}
                    </Field>
                    <Field label="Scoring rule" className="sm:col-span-2">
                      <select className="input-sm" value={s.rule} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { rule: e.target.value }); }}>
                        {Object.entries(RULE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                      </select>
                    </Field>
                    <Field label="Weight" className="sm:col-span-1">
                      <input className="input-sm" type="number" min={0} step="any" value={s.weight} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { weight: Number(e.target.value) }); }} />
                    </Field>
                    <Field label="Standard" className="sm:col-span-2">
                      <input className="input-sm" value={s.standard_ref} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { standard_ref: e.target.value }); }} />
                    </Field>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3 text-xs">
                      <label className="flex items-center gap-1.5"><input type="checkbox" className="accent-brand-600" checked={s.mandatory} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { mandatory: e.target.checked }); }} /> Mandatory (failure disqualifies)</label>
                      <label className="flex items-center gap-1.5">Input
                        <select className="input-sm w-24" value={s.data_type} onChange={(e) => { setSpecsTouched(true); upd(specs, setSpecs, i, { data_type: e.target.value }); }}>
                          {["number", "text", "select", "boolean"].map((x) => <option key={x}>{x}</option>)}
                        </select>
                      </label>
                      {s.data_type === "select" && (
                        <input className="input-sm w-56" placeholder="options, comma separated" value={s.options.join(", ")} onChange={(e) => upd(specs, setSpecs, i, { options: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button type="button" className="btn-ghost btn-sm" onClick={() => move(specs, setSpecs, i, -1)}><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button type="button" className="btn-ghost btn-sm" onClick={() => move(specs, setSpecs, i, 1)}><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => { setSpecsTouched(true); setSpecs(specs.filter((_, j) => j !== i)); }}><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </div>
              ))}
              {specs.length === 0 && <div className="py-6 text-center text-sm text-slate-400">Choose an equipment category in Basics to load its specification template, or add parameters manually.</div>}
            </div>
          </div>
          {specs.length > 1 && specs.length <= 12 && (
            <div className="card p-4">
              <WeightEditor title="Optional: derive parameter weights with AHP" items={specs.map((s) => s.name || "(unnamed)")} weights={specs.map((s) => s.weight)} onChange={(ws) => { setSpecsTouched(true); setSpecs(specs.map((s, i) => ({ ...s, weight: ws[i] }))); }} />
            </div>
          )}
          <div className="card p-4">
            <div className="mb-2 text-sm font-semibold text-ink">Required vendor certifications</div>
            <p className="mb-3 text-xs text-slate-500">Feeds the “qualification” part of the technical score; missing certifications are flagged.</p>
            <div className="flex flex-wrap gap-2">
              {p.certifications.map((c) => {
                const on = requiredCerts.includes(c);
                return (
                  <button type="button" key={c} onClick={() => setRequiredCerts(on ? requiredCerts.filter((x) => x !== c) : [...requiredCerts, c])} className={clsx("chip border", on ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 bg-white text-slate-600")}>
                    {on && <Check className="mr-1 h-3 w-3" />}{c}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-ink">P2P cost break-up ({heads.length} heads)</div>
                <div className="text-xs text-slate-500">Vendors price each head. Unpriced heads are loaded with the highest price quoted by other qualified bidders.</div>
              </div>
              <button type="button" className="btn-secondary btn-sm" onClick={() => setHeads([...heads, { key: uid(), name: "", description: "", weight: 5 }])}><Plus className="h-3.5 w-3.5" /> Add cost head</button>
            </div>
            <div className="space-y-2">
              {heads.map((h, i) => (
                <div key={h.key} className="grid items-end gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-12">
                  <Field label="Cost head" className="sm:col-span-4"><input className="input-sm" value={h.name} onChange={(e) => upd(heads, setHeads, i, { name: e.target.value })} /></Field>
                  <Field label="Description" className="sm:col-span-6"><input className="input-sm" value={h.description} onChange={(e) => upd(heads, setHeads, i, { description: e.target.value })} /></Field>
                  <div className="flex items-end gap-1 sm:col-span-2">
                    <span className="mb-1 w-12 text-right text-xs tabular-nums text-slate-500">{headTotal ? ((100 * h.weight) / headTotal).toFixed(1) : 0}%</span>
                    <button type="button" className="btn-ghost btn-sm" onClick={() => move(heads, setHeads, i, -1)}><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => setHeads(heads.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-4">
            <WeightEditor title="Cost head weights" items={heads.map((h) => h.name || "(unnamed)")} weights={heads.map((h) => h.weight)} onChange={(ws) => setHeads(heads.map((h, i) => ({ ...h, weight: ws[i] })))} />
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          {Object.entries(TERM_CATEGORIES).map(([cat, label]) => {
            const list = terms.map((t, i) => ({ t, i })).filter((x) => x.t.category === cat);
            const unused = p.termTemplates.filter((tt) => tt.category === cat && !terms.some((t) => t.title === tt.title));
            return (
              <div key={cat} className="card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-ink">{label} terms ({list.length})</div>
                  <div className="flex flex-wrap gap-2">
                    {unused.length > 0 && (
                      <select className="input-sm w-56" value="" onChange={(e) => {
                        const tt = p.termTemplates.find((x) => String(x.id) === e.target.value);
                        if (tt) setTerms([...terms, { key: uid(), category: tt.category, title: tt.title, description: tt.description ?? "", expected_value: tt.expected_value ?? "", response_type: tt.response_type, unit: tt.unit ?? "", weight: Number(tt.weight), mandatory: tt.mandatory, loading_percent: Number(tt.loading_percent) }]);
                      }}>
                        <option value="">+ Add from library…</option>
                        {unused.map((u) => <option key={u.id} value={u.id}>{u.title}</option>)}
                      </select>
                    )}
                    <button type="button" className="btn-secondary btn-sm" onClick={() => setTerms([...terms, { key: uid(), category: cat, title: "", description: "", expected_value: "Accepted", response_type: "accept", unit: "", weight: 3, mandatory: false, loading_percent: 0 }])}><Plus className="h-3.5 w-3.5" /> Custom clause</button>
                  </div>
                </div>
                <div className="space-y-2">
                  {list.map(({ t, i }) => (
                    <div key={t.key} className="rounded-lg border border-slate-200 p-2">
                      <div className="grid gap-2 sm:grid-cols-12">
                        <Field label="Clause" className="sm:col-span-4"><input className="input-sm" value={t.title} onChange={(e) => upd(terms, setTerms, i, { title: e.target.value })} /></Field>
                        <Field label="Response type" className="sm:col-span-3">
                          <select className="input-sm" value={t.response_type} onChange={(e) => upd(terms, setTerms, i, { response_type: e.target.value })}>
                            {Object.entries(TERM_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                          </select>
                        </Field>
                        <Field label={`Expected${t.unit ? ` (${t.unit})` : ""}`} className="sm:col-span-2"><input className="input-sm" value={t.expected_value} onChange={(e) => upd(terms, setTerms, i, { expected_value: e.target.value })} /></Field>
                        <Field label="Weight" className="sm:col-span-1"><input className="input-sm" type="number" min={0} step="any" value={t.weight} onChange={(e) => upd(terms, setTerms, i, { weight: Number(e.target.value) })} /></Field>
                        <Field label="Loading %" className="sm:col-span-1"><input className="input-sm" type="number" min={0} step="any" value={t.loading_percent} onChange={(e) => upd(terms, setTerms, i, { loading_percent: Number(e.target.value) })} /></Field>
                        <div className="flex items-end justify-end sm:col-span-1">
                          <button type="button" className="btn-ghost btn-sm text-rose-600" onClick={() => setTerms(terms.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></button>
                        </div>
                        <Field label="Description" className="sm:col-span-10"><input className="input-sm" value={t.description} onChange={(e) => upd(terms, setTerms, i, { description: e.target.value })} /></Field>
                        <label className="flex items-end gap-1.5 pb-1 text-xs sm:col-span-2"><input type="checkbox" className="accent-brand-600" checked={t.mandatory} onChange={(e) => upd(terms, setTerms, i, { mandatory: e.target.checked })} /> Mandatory</label>
                      </div>
                    </div>
                  ))}
                  {list.length === 0 && <div className="py-3 text-center text-xs text-slate-400">No {label.toLowerCase()} terms</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-4">
          <div className="card p-4">
            <WeightEditor compact title="Pillar weights: Technical vs P2P cost vs Terms & conditions" items={["Technical", "P2P cost", "Terms & conditions"]} weights={[evalCfg.main.technical, evalCfg.main.cost, evalCfg.main.terms]} onChange={(ws) => setEvalCfg({ ...evalCfg, main: { technical: ws[0], cost: ws[1], terms: ws[2] } })} />
          </div>
          <div className="card p-4">
            <WeightEditor compact title="Inside Technical: spec compliance vs certifications vs past quality" items={["Specification compliance", "Certifications / qualification", "Past quality performance"]} weights={[evalCfg.techSub.specs, evalCfg.techSub.qualification, evalCfg.techSub.performance]} onChange={(ws) => setEvalCfg({ ...evalCfg, techSub: { specs: ws[0], qualification: ws[1], performance: ws[2] } })} />
            <p className="mt-2 flex gap-1 text-xs text-slate-500"><Info className="h-3.5 w-3.5 shrink-0" /> If no certifications are required or a vendor has no quality history, that component is skipped and the others are re-normalised.</p>
          </div>
          <div className="card grid gap-4 p-4 sm:grid-cols-2">
            <Field label="Ranking method" hint="All three are always computed for cross-checking; this one decides the rank.">
              <select className="input" value={evalCfg.method} onChange={(e) => setEvalCfg({ ...evalCfg, method: e.target.value })}>
                <option value="weighted">Weighted sum / QCBS (recommended)</option>
                <option value="topsis">TOPSIS (closeness to ideal vendor)</option>
                <option value="l1">L1 – lowest evaluated cost among technically qualified</option>
              </select>
            </Field>
            <Field label={`Cost score: share from total evaluated price (${evalCfg.costTotalShare}%)`} hint="Rest comes from head-wise weighted scores.">
              <input type="range" min={0} max={100} className="w-full accent-brand-600" value={evalCfg.costTotalShare} onChange={(e) => setEvalCfg({ ...evalCfg, costTotalShare: Number(e.target.value) })} />
            </Field>
            <Field label="Technical qualifying cut-off (0–100)" hint="Two-envelope practice: bids below this are not commercially ranked.">
              <input className="input" type="number" min={0} max={100} value={evalCfg.tech_threshold} onChange={(e) => setEvalCfg({ ...evalCfg, tech_threshold: Number(e.target.value) })} />
            </Field>
            <Field label="Tie band (points)" hint="Vendors whose final scores are within this band are treated as tied.">
              <input className="input" type="number" min={0} step="0.1" value={evalCfg.tie_threshold} onChange={(e) => setEvalCfg({ ...evalCfg, tie_threshold: Number(e.target.value) })} />
            </Field>
            <div className="sm:col-span-2">
              <div className="label">Tie-breaker order</div>
              <div className="space-y-1">
                {evalCfg.tie_breakers.map((b: string, i: number) => (
                  <div key={b} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
                    <span className="w-5 text-xs text-slate-400">{i + 1}.</span>
                    <span className="flex-1">{BREAKERS[b] ?? b}</span>
                    <button type="button" className="btn-ghost btn-sm" onClick={() => { const c = [...evalCfg.tie_breakers]; if (i > 0) { [c[i - 1], c[i]] = [c[i], c[i - 1]]; setEvalCfg({ ...evalCfg, tie_breakers: c }); } }}><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" className="btn-ghost btn-sm" onClick={() => { const c = [...evalCfg.tie_breakers]; if (i < c.length - 1) { [c[i + 1], c[i]] = [c[i], c[i + 1]]; setEvalCfg({ ...evalCfg, tie_breakers: c }); } }}><ArrowDown className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={evalCfg.strict_mandatory} onChange={(e) => setEvalCfg({ ...evalCfg, strict_mandatory: e.target.checked })} /> Disqualify bids that fail a mandatory spec or term</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={evalCfg.exclude_expired} onChange={(e) => setEvalCfg({ ...evalCfg, exclude_expired: e.target.checked })} /> Exclude quotations whose validity has expired</label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" className="accent-brand-600" checked={basics.disclose_weights} onChange={(e) => setBasics({ ...basics, disclose_weights: e.target.checked })} /> Show evaluation weights to vendors in the RFQ</label>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="card space-y-4 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Who can bid?">
              <select className="input" value={basics.visibility} onChange={(e) => setBasics({ ...basics, visibility: e.target.value })}>
                <option value="invited">Invited vendors only (closed tender)</option>
                <option value="open">Open to all approved vendors supplying this category</option>
              </select>
            </Field>
            <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" className="accent-brand-600" checked={vendorFilter} onChange={(e) => setVendorFilter(e.target.checked)} /> Only show vendors registered for {category?.name ?? "this category"}</label>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span>{invited.length} vendor(s) selected</span>
            <div className="flex gap-2">
              <button type="button" className="btn-ghost btn-sm" onClick={() => setInvited(Array.from(new Set([...invited, ...sortedVendors.map((v) => v.id)])))}>Select all shown</button>
              <button type="button" className="btn-ghost btn-sm" onClick={() => setInvited([])}>Clear</button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {sortedVendors.map((v) => {
              const on = invited.includes(v.id);
              const missing = requiredCerts.filter((c) => !(v.certifications || []).includes(c));
              return (
                <label key={v.id} className={clsx("flex cursor-pointer gap-3 rounded-lg border p-3", on ? "border-brand-500 bg-brand-50" : "border-slate-200")}>
                  <input type="checkbox" className="mt-1 accent-brand-600" checked={on} onChange={() => setInvited(on ? invited.filter((x) => x !== v.id) : [...invited, v.id])} />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-ink">{v.company_name}</div>
                    <div className="text-xs text-slate-500">{[v.city, v.country].filter(Boolean).join(", ")} {v.quality !== null && v.quality !== undefined ? `· quality avg ${Number(v.quality).toFixed(0)}` : ""} {v.wins ? `· ${v.wins} past award(s)` : ""}</div>
                    {missing.length > 0 && <div className="mt-1 text-xs text-amber-700">Missing: {missing.join(", ")}</div>}
                  </div>
                </label>
              );
            })}
            {sortedVendors.length === 0 && <div className="text-sm text-slate-500 sm:col-span-2">No approved vendors match. Untick the filter above or approve vendors under Vendors.</div>}
          </div>
        </div>
      )}

      {/* Action bar */}
      <div className="no-print fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur lg:left-60">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
            {step < STEPS.length - 1 && <button type="button" className="btn-secondary" onClick={() => setStep(step + 1)}>Next</button>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {error && <span className="max-w-xs text-xs text-rose-600">{error}</span>}
            <button type="button" className="btn-secondary" disabled={busy || !basics.title} onClick={() => save(false)}>Save draft</button>
            <button type="button" className="btn-primary" disabled={busy || missingForPublish.length > 0} title={missingForPublish.length ? `Missing: ${missingForPublish.join(", ")}` : ""} onClick={() => save(true)}>
              {busy ? "Saving…" : "Publish RFQ"}
            </button>
          </div>
        </div>
        {missingForPublish.length > 0 && <div className="mx-auto mt-1 max-w-7xl text-[11px] text-slate-500">To publish: {missingForPublish.join(" · ")}</div>}
      </div>
      <Alert error={null} />
    </div>
  );
}
