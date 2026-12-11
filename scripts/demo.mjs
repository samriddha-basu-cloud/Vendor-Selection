// Loads realistic demo data through the public API (also serves as an end-to-end test).
// Usage: BASE_URL=http://localhost:3000 ADMIN_EMAIL=you@co.com ADMIN_PASSWORD=secret node scripts/demo.mjs
const BASE = process.env.BASE_URL || "http://localhost:3000";
const ADMIN = { email: process.env.ADMIN_EMAIL || "admin@demo.local", password: process.env.ADMIN_PASSWORD || "admin12345" };

function client() {
  let cookie = "";
  return async (path, method = "GET", body) => {
    const res = await fetch(BASE + path, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { Cookie: cookie } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "manual",
    });
    const set = res.headers.getSetCookie?.() || [];
    if (set.length) cookie = set.map((c) => c.split(";")[0]).join("; ");
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = text; }
    if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${typeof json === "string" ? json.slice(0, 200) : JSON.stringify(json)}`);
    return json;
  };
}

const org = client();
const log = (...a) => console.log("•", ...a);
const days = (n) => new Date(Date.now() + n * 86400000).toISOString();

async function main() {
  try { await org("/api/orgs/signup", "POST", { name: "Demo Admin", orgName: "Demo Petrochemicals Ltd.", currency: "INR", ...ADMIN }); log("organization + admin created"); }
  catch { await org("/api/auth/login", "POST", ADMIN); log("admin logged in"); }
  const cat = await org("/api/catalog");
  const he = cat.categories.find((c) => c.name.startsWith("Shell & Tube"));
  const pumpCat = cat.categories.find((c) => c.name === "Centrifugal Pump");
  const heType = cat.types.find((t) => t.category_id === he.id && t.name.startsWith("Floating head – split"));

  const vendorDefs = [
    ["Godavari Heat Transfer Pvt Ltd", "Vadodara", ["ISO 9001 (Quality)", "ASME U Stamp", "TEMA Member", "ISO 45001 (OH&S)"], 88],
    ["Konkan Process Equipment", "Pune", ["ISO 9001 (Quality)", "ASME U Stamp"], 76],
    ["Bharat Fabricators & Engineers", "Chennai", ["ISO 9001 (Quality)", "IBR Approved Manufacturer"], 64],
    ["Gulf Thermal Systems FZE", "Dubai", ["ISO 9001 (Quality)", "ASME U Stamp", "PED 2014/68/EU (CE)", "ISO 14001 (Environment)"], null],
  ];
  const vendors = [];
  for (const [name, city, certs, quality] of vendorDefs) {
    const slug = name.split(" ")[0].toLowerCase();
    try {
      const r = await org("/api/vendors", "POST", { company_name: name, email: `${slug}@vendor.demo`, city, country: city === "Dubai" ? "UAE" : "India", certifications: certs, categories: [he.id, pumpCat.id] });
      vendors.push({ id: r.id, name, email: r.email, password: r.password, quality });
      if (quality !== null) {
        await org("/api/quality", "POST", { vendor_id: r.id, category_id: he.id, inspection_type: "FAT", result: quality > 70 ? "pass" : "conditional", score: quality, ncr_count: quality > 80 ? 0 : 2, inspector: "TPI – Bureau Veritas", inspected_on: days(-200).slice(0, 10) });
      }
    } catch (e) { console.log("  vendor exists?", e.message); }
  }
  log(`vendors: ${vendors.length}`);
  if (!vendors.length) return;

  const specs = cat.specTemplates.filter((s) => s.category_id === he.id && (!s.type_id || s.type_id === heType.id)).map((s) => ({ ...s, required_value: s.default_value ?? "" }));
  const set = (name, v) => { const s = specs.find((x) => x.name === name); if (s) s.required_value = v; };
  set("Heat duty", "2500"); set("Design pressure – shell side", "15"); set("Design pressure – tube side", "25"); set("Design temperature – shell side", "250"); set("Design temperature – tube side", "200"); set("Heat transfer area", "180");
  const rfq = await org("/api/rfqs", "POST", {
    title: "Crude preheat exchanger E-101 A/B", description: "2 x shells in series, crude vs. kerosene pump-around. TEMA AES, sour service.",
    category_id: he.id, type_id: heType.id, quantity: 2, unit: "Nos", plant_location: "Refinery CDU-2 revamp", delivery_location: "Site, Jamnagar", incoterm: "FOR site (DAP)", currency: "INR",
    estimated_budget: 26000000, required_delivery_date: days(200).slice(0, 10), bid_due_date: days(10), validity_days: 90, visibility: "invited",
    specs, heads: cat.headTemplates.map((h) => ({ name: h.name, description: h.description, weight: Number(h.default_weight) })),
    terms: cat.termTemplates.map((t) => ({ ...t })), required_certifications: ["ASME U Stamp", "ISO 9001 (Quality)"],
    weights: { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
    method: "weighted", tech_threshold: 60, tie_threshold: 2, vendors: vendors.map((v) => v.id), publish: true,
  });
  log("RFQ published", rfq.id);

  const full = await org(`/api/rfqs/${rfq.id}/evaluation`);
  void full;
  const bundleSpecs = specs; // names map to rfq specs by order
  const profiles = [
    { factor: 1.0, price: 1.0, dev: [], warranty: 18, delivery: 26, validity: 90 },
    { factor: 1.05, price: 0.9, dev: ["Limitation of liability"], warranty: 12, delivery: 30, validity: 60 },
    { factor: 0.93, price: 0.82, dev: ["Firm prices – no price variation"], warranty: 12, delivery: 22, validity: 90 },
    { factor: 1.1, price: 1.12, dev: [], warranty: 24, delivery: 34, validity: 120 },
  ];
  const ev0 = await org(`/api/rfqs/${rfq.id}/evaluation`);
  void ev0;
  // Fetch rfq spec ids via the export-free path: re-read evaluation after a draft save gives ids; simpler: the vendor endpoint accepts ids, so read them from the catalog of this RFQ
  const rfqSpecs = await org(`/api/rfqs/${rfq.id}/structure`).catch(() => null);
  if (!rfqSpecs) throw new Error("structure endpoint missing");
  for (let i = 0; i < vendors.length; i++) {
    const v = vendors[i], p = profiles[i];
    const vc = client();
    await vc("/api/vendor-auth/login", "POST", { email: v.email, password: v.password });
    const base = 1900000;
    const costs = rfqSpecs.heads.map((h, k) => ({ cost_head_id: h.id, amount: k === 9 && i === 2 ? null : Math.round(base * (Number(h.weight) / 8) * p.price * (1 + ((i * 7 + k * 3) % 9) / 50)) }));
    const specResp = rfqSpecs.specs.map((s) => {
      const r = parseFloat(s.required_value);
      let offered = s.required_value || "Yes";
      if (!isNaN(r)) {
        if (s.rule === "min" || s.rule === "higher_better") offered = String(+(r * p.factor).toFixed(1));
        else if (s.rule === "max" || s.rule === "lower_better") offered = String(+(r / p.factor).toFixed(1));
      } else if (s.rule === "higher_better") offered = String(Math.round(520 * p.factor));
      return { spec_id: s.id, offered_value: offered, compliance: s.rule === "min" && p.factor < 1 ? "deviate" : "comply", remarks: "" };
    });
    const termResp = rfqSpecs.terms.map((t) => {
      if (t.title.startsWith("Warranty")) return { term_id: t.id, value: String(p.warranty) };
      if (t.title.startsWith("Delivery period")) return { term_id: t.id, value: String(p.delivery) };
      if (t.response_type !== "accept") return { term_id: t.id, value: t.expected_value };
      return { term_id: t.id, response: p.dev.some((d) => t.title.startsWith(d)) ? "deviate" : "accept", remarks: p.dev.some((d) => t.title.startsWith(d)) ? "Subject to mutual discussion" : "" };
    });
    await vc(`/api/vendor/rfqs/${rfq.id}/quotation`, "POST", { action: "submit", delivery_weeks: p.delivery, validity_days_vendor: p.validity, specs: specResp, costs, terms: termResp });
    await vc(`/api/vendor/rfqs/${rfq.id}/messages`, "POST", { body: `Please confirm if ${i % 2 ? "Inconel" : "SS 316L"} tubes are acceptable as an alternative.` });
    log(`quote submitted by ${v.name}`);
  }
  await org(`/api/rfqs/${rfq.id}/messages`, "POST", { body: "Addendum 1: alternative tube materials must be quoted as a separate option; base offer per data sheet." });
  const ev = await org(`/api/rfqs/${rfq.id}/evaluation`);
  ev.results.forEach((r) => log(`  #${r.rank ?? "DQ"} ${r.vendorName} score ${r.score} T ${r.technical} C ${r.cost} TC ${r.terms} ${r.disqualReasons.join("; ")}`));
  ev.recommendation.forEach((r) => log("  " + r));
  await org(`/api/rfqs/${rfq.id}`, "PATCH", { action: "close_bidding" });
  const qid = ev.winner.quotationId;
  const award = await org(`/api/rfqs/${rfq.id}/award`, "POST", { quotation_id: qid, amount: Math.round(ev.winner.quotedTotal * 0.97), expected_delivery: days(190).slice(0, 10), justification: "Rank 1; 3% negotiated discount." });
  log("awarded → PO", award.po_id);
  for (const st of ["accepted", "design_approval", "material_procurement", "fabrication"]) await org(`/api/orders/${award.po_id}/events`, "POST", { status: st, note: `Moved to ${st}` });
  await org("/api/quality", "POST", { vendor_id: ev.winner.vendorId, po_id: award.po_id, inspection_type: "Hydrotest", result: "pass", score: 92, ncr_count: 0, inspector: "TPI – Lloyd's Register" });

  // Second RFQ left in evaluation: pumps
  const pSpecs = cat.specTemplates.filter((s) => s.category_id === pumpCat.id).map((s) => ({ ...s, required_value: s.default_value ?? "" }));
  const ps = (n, v) => { const s = pSpecs.find((x) => x.name === n); if (s) s.required_value = v; };
  ps("Rated flow", "320"); ps("Rated differential head", "145"); ps("NPSH required", "4.5"); ps("Motor rating", "200");
  const rfq2 = await org("/api/rfqs", "POST", {
    title: "Crude charge pumps P-101 A/B (BB2)", category_id: pumpCat.id, quantity: 2, currency: "INR", estimated_budget: 14000000, bid_due_date: days(5), validity_days: 90,
    specs: pSpecs, heads: cat.headTemplates.slice(0, 10).map((h) => ({ name: h.name, weight: Number(h.default_weight) })), terms: cat.termTemplates.filter((t) => t.category !== "hse"),
    required_certifications: ["API Monogram", "ISO 9001 (Quality)"], weights: { main: { technical: 50, cost: 35, terms: 15 }, techSub: { specs: 75, qualification: 10, performance: 15 }, costTotalShare: 40 },
    method: "topsis", tie_threshold: 2.5, vendors: vendors.map((v) => v.id), publish: true,
  });
  const st2 = await org(`/api/rfqs/${rfq2.id}/structure`);
  for (let i = 0; i < 3; i++) {
    const v = vendors[i];
    const vc = client();
    await vc("/api/vendor-auth/login", "POST", { email: v.email, password: v.password });
    const f = [1.02, 1.0, 1.04][i], pr = [1.0, 0.94, 1.03][i];
    await vc(`/api/vendor/rfqs/${rfq2.id}/quotation`, "POST", {
      action: "submit", delivery_weeks: 30 + i * 2, validity_days_vendor: 90,
      specs: st2.specs.map((s) => { const r = parseFloat(s.required_value); return { spec_id: s.id, offered_value: isNaN(r) ? (s.required_value || "Yes") : String(s.rule === "max" || s.rule === "lower_better" ? +(r / f).toFixed(2) : +(r * f).toFixed(1)), compliance: "comply" }; }).map((x, k) => (st2.specs[k].name.startsWith("Pump efficiency") ? { ...x, offered_value: String([78, 76, 80][i]) } : st2.specs[k].name.startsWith("Absorbed power") ? { ...x, offered_value: String([182, 188, 176][i]) } : x)),
      costs: st2.heads.map((h, k) => ({ cost_head_id: h.id, amount: Math.round(130000 * Number(h.weight) * pr * (1 + ((i + k) % 4) / 40)) })),
      terms: st2.terms.map((t) => (t.response_type === "accept" ? { term_id: t.id, response: "accept" } : { term_id: t.id, value: t.expected_value })),
    });
  }
  await org(`/api/rfqs/${rfq2.id}`, "PATCH", { action: "close_bidding" });
  const ev2 = await org(`/api/rfqs/${rfq2.id}/evaluation`);
  ev2.results.forEach((r) => log(`  pumps #${r.rank ?? "DQ"} ${r.vendorName} ${r.score}`));
  ev2.ties.forEach((t) => log("  tie: " + t.explanation));
  log("demo data loaded ✔");
  console.log("\nVendor logins:");
  vendors.forEach((v) => console.log(`  ${v.email} / ${v.password}`));
}

main().catch((e) => { console.error(e); process.exit(1); });
