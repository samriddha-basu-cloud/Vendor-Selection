// Seeds two read-only case-study organizations used by the showcase pages (case1 / case2).
// Everything is created through plain SQL so it works at build time (Neon) and locally (PGlite).
// All company and person names are fictional.
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { createOrganization } from "./catalog.mjs";

const DAY = 86_400_000;
const ago = (d, h = 10) => new Date(Date.now() - d * DAY + (h - 12) * 3_600_000);
const iso = (d) => ago(d).toISOString();
const dateOnly = (d) => ago(d).toISOString().slice(0, 10);
const num = (v) => {
  const m = String(v ?? "").replace(/,/g, "").match(/^-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
};
const round = (v, step = 1) => Math.round(v / step) * step;

// --------------------------------------------------------------------------------------------
// Case definitions
// --------------------------------------------------------------------------------------------
const CASES = {
  case1: {
    org: { name: "Kaveri Refining & Petrochemicals Ltd.", slug: "kaveri-refining-demo", currency: "INR", rfqPrefix: "KRPL", poPrefix: "KRPL-PO", industry: "Refinery & petrochemicals", location: "Jamnagar, Gujarat, India" },
    users: [
      ["Ananya Rao", "ananya.rao@kaveri.demo", "admin"],
      ["Rohit Mehta", "rohit.mehta@kaveri.demo", "buyer"],
      ["Dr. S. Iyer", "s.iyer@kaveri.demo", "evaluator"],
      ["Priya Nair", "priya.nair@kaveri.demo", "viewer"],
    ],
    vendors: [
      { key: "godavari", name: "Godavari Heat Transfer Pvt Ltd", city: "Vadodara", country: "India", certs: ["ISO 9001 (Quality)", "ASME U Stamp", "TEMA Member", "ISO 45001 (OH&S)", "ISO 3834 (Welding)"], cats: ["Shell & Tube Heat Exchanger", "Air Cooled Heat Exchanger", "Pressure Vessel / Drum"], year: 1994, turnover: 4200000000, employees: 620, capacity: "Shell ID up to 3.2 m, 250 t crane, in-house PWHT furnace", experience: "350+ TEMA R exchangers for Indian refineries since 1998; hydro-processing high-pressure exchangers; screw-plug exchangers.", quality: [[92, "FAT", 0, 420], [88, "Hydrotest", 1, 300], [94, "Site inspection", 0, 160]] },
      { key: "konkan", name: "Konkan Process Equipment", city: "Pune", country: "India", certs: ["ISO 9001 (Quality)", "ASME U Stamp", "ISO 14001 (Environment)"], cats: ["Shell & Tube Heat Exchanger", "Pressure Vessel / Drum", "Storage Tank"], year: 2003, turnover: 2100000000, employees: 310, capacity: "Shell ID up to 2.4 m, 120 t crane", experience: "Exchangers and drums for fertilizer and petrochemical plants; 180+ ASME U-stamped vessels.", quality: [[81, "FAT", 1, 380], [76, "Hydrotest", 2, 250]] },
      { key: "narmada", name: "Narmada Fabricators & Engineers", city: "Chennai", country: "India", certs: ["ISO 9001 (Quality)", "IBR Approved Manufacturer"], cats: ["Shell & Tube Heat Exchanger", "Pressure Vessel / Drum", "Storage Tank"], year: 2011, turnover: 650000000, employees: 140, capacity: "Shell ID up to 1.6 m", experience: "Utility exchangers and boiler auxiliaries.", quality: [[62, "Stage inspection", 3, 210]] },
      { key: "gulf", name: "Gulf Thermal Systems FZE", city: "Dubai", country: "UAE", certs: ["ISO 9001 (Quality)", "ASME U Stamp", "PED 2014/68/EU (CE)", "ISO 14001 (Environment)", "TEMA Member"], cats: ["Shell & Tube Heat Exchanger", "Air Cooled Heat Exchanger", "Plate Heat Exchanger"], year: 1988, turnover: 9800000000, employees: 1100, capacity: "Shell ID up to 4 m, 400 t crane, export packing yard", experience: "Middle-East refinery heat transfer packages, breech-lock exchangers.", quality: [] },
      { key: "deccan", name: "Deccan Pressure Vessels Ltd", city: "Hyderabad", country: "India", certs: ["ISO 9001 (Quality)"], cats: ["Pressure Vessel / Drum", "Shell & Tube Heat Exchanger"], year: 2008, turnover: 900000000, employees: 190, capacity: "Shell ID up to 2 m", experience: "Drums and columns for chemical plants.", quality: [[55, "FAT", 4, 330], [61, "Hydrotest", 2, 120]] },
      { key: "sahyadri", name: "Sahyadri Valves & Fittings", city: "Kolhapur", country: "India", certs: ["ISO 9001 (Quality)", "API Monogram"], cats: ["Valve", "Piping, Fittings & Flanges"], year: 2015, turnover: 300000000, employees: 85, capacity: "Valves up to 24 in, Class 1500", experience: "Gate/globe/check valves for utilities.", quality: [], status: "pending" },
    ],
    rfqs: [
      {
        key: "main",
        title: "Crude preheat exchangers E-101 A/B – CDU-2 revamp",
        category: "Shell & Tube Heat Exchanger",
        type: "Floating head – split ring (AES)",
        description: "Two shells in series, crude (tube side) vs. kerosene pump-around (shell side). Sour service, NACE MR0103. Replacement of fouled exchangers during the 2027 turnaround – delivery is critical.",
        quantity: 2, budget: 26000000, plant: "CDU-2, Jamnagar refinery", delivery: "Refinery stores, Jamnagar (FOR site)", validity: 90, start: 120,
        method: "weighted", weights: { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 75, tie: 2, certs: ["ASME U Stamp", "ISO 9001 (Quality)", "TEMA Member"], disclose: true,
        spec: { "Heat duty": "2500", "Design pressure – shell side": "15", "Design pressure – tube side": "25", "Design temperature – shell side": "250", "Design temperature – tube side": "200", "Heat transfer area": "180" },
        status: "awarded", awardTo: "godavari", awardCut: 0.97, justification: "Rank 1 after the tie-break on technical score. BAFO (R2) price accepted; additional 3% negotiated during PO finalisation. Delivery of 26 weeks meets the turnaround window.",
        po: { stage: "fabrication", expectedIn: 95 },
        quotes: {
          godavari: { tech: 1.02, price: 1.0, warranty: 18, deliveryWk: 26, revisions: [1.06], validity: 90, extras: { "Overall heat transfer coefficient (U)": "540" }, override: { "Tube OD x BWG": [100, "Offered 19.05 x 12 BWG – heavier gauge accepted by process engineering"] } },
          konkan: { tech: 1.0, price: 0.85, warranty: 12, deliveryWk: 30, validity: 60, validityFlow: "countered-accepted", orgDays: 75, deviate: ["Limitation of liability", "Liquidated damages for delay"], extras: { "Overall heat transfer coefficient (U)": "505" } },
          narmada: { tech: 0.92, price: 0.79, warranty: 12, deliveryWk: 24, validity: 90, deviate: ["Firm prices"], extras: { "Overall heat transfer coefficient (U)": "470" } },
          gulf: { tech: 1.06, price: 1.13, warranty: 24, deliveryWk: 34, validity: 120, validityFlow: "proposed", unquoted: ["Spares (Commissioning + 2-year)"], extras: { "Overall heat transfer coefficient (U)": "565" } },
          deccan: { tech: 1.0, price: 0.9, warranty: 12, deliveryWk: 28, validity: 90, deviateSpecs: ["Shell material", "Tube material", "Tube OD x BWG", "Radiography extent"], noFeature: ["ASME U-stamp on nameplate"], extras: { "Overall heat transfer coefficient (U)": "430", "TEMA class": "C", "Over-design / excess area": "5" }, deviate: ["Performance bank guarantee", "Dispute resolution", "Indemnity"] },
        },
        messages: [
          ["vendor", "konkan", "Please confirm whether SS 316L tubes may be offered as an alternative to ASTM A179."],
          ["org", null, "Addendum 1: Alternative tube metallurgy may be quoted as a separate option only. The base offer must comply with the data sheet (ASTM A179, NACE MR0103)."],
          ["vendor", "gulf", "We propose 120 days validity due to steel price volatility. Spares will be quoted after drawing approval."],
          ["org", "gulf", "Noted. Unpriced spares will be loaded at the highest competing price during evaluation as per the RFQ."],
        ],
      },
      {
        key: "drums",
        title: "Reflux drum V-205 & KO drum V-210 – sour water stripper",
        category: "Pressure Vessel / Drum",
        type: "Horizontal drum",
        description: "Two horizontal drums, carbon steel with HIC-resistant plates, PWHT, 100% RT.",
        quantity: 2, budget: 9500000, plant: "SWS unit", delivery: "Jamnagar site", validity: 90, start: 40,
        method: "weighted", weights: { main: { technical: 40, cost: 45, terms: 15 }, techSub: { specs: 75, qualification: 10, performance: 15 }, costTotalShare: 40 },
        threshold: 65, tie: 1.5, certs: ["ASME U Stamp"],
        spec: { "Design pressure": "12", "Design temperature": "180", "Volume": "28", "Hydrotest pressure": "17" },
        status: "evaluation",
        quotes: {
          godavari: { tech: 1.0, price: 1.04, warranty: 18, deliveryWk: 22, validity: 90 },
          konkan: { tech: 1.0, price: 0.95, warranty: 12, deliveryWk: 20, validity: 90 },
          deccan: { tech: 1.0, price: 0.9, warranty: 12, deliveryWk: 24, validity: 60, validityFlow: "countered", orgDays: 90, deviateSpecs: ["Radiography extent"] },
          narmada: { tech: 1.0, price: 0.86, warranty: 12, deliveryWk: 26, validity: 90, noFeature: ["ASME U-stamp on nameplate", "Post-weld heat treatment (PWHT)"] },
        },
      },
      {
        key: "acc",
        title: "Air-cooled condenser for VDU overhead",
        category: "Air Cooled Heat Exchanger",
        type: "Induced draft",
        description: "Two-bay induced draft ACC with VFD fans; design ambient 45 °C.",
        quantity: 1, budget: 18000000, plant: "Vacuum distillation unit", delivery: "Jamnagar site", validity: 90, start: 6, due: -9,
        method: "weighted", weights: { main: { technical: 50, cost: 35, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 65, tie: 2, certs: ["ASME U Stamp"],
        spec: { "Heat duty": "8200", "Design pressure": "6", "Design temperature": "180", "Design ambient air temperature": "45" },
        status: "published",
        quotes: { godavari: { tech: 1.01, price: 1.0, warranty: 18, deliveryWk: 28, validity: 90, draft: true }, gulf: { tech: 1.04, price: 1.08, warranty: 24, deliveryWk: 32, validity: 90 } },
        invite: ["godavari", "gulf", "konkan"],
      },
      {
        key: "heater",
        title: "Fired heater H-101 radiant coil replacement",
        category: "Fired Heater / Furnace",
        description: "Draft – scope under review with process & inspection teams.",
        quantity: 1, budget: 42000000, plant: "CDU-2", validity: 120, start: 2,
        method: "topsis", weights: { main: { technical: 55, cost: 30, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 70, tie: 2, certs: [], spec: { "Absorbed duty": "38" },
        status: "draft", quotes: {},
      },
      {
        key: "hist1",
        title: "Kerosene product cooler E-310 replacement",
        category: "Shell & Tube Heat Exchanger",
        type: "Fixed tubesheet (BEM/NEN)",
        quantity: 1, budget: 7800000, plant: "Kerosene Merox unit", validity: 90, start: 300,
        method: "weighted", weights: { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 65, tie: 2, certs: ["ASME U Stamp"], spec: { "Heat duty": "900", "Design pressure – shell side": "10", "Design pressure – tube side": "8", "Design temperature – shell side": "150", "Design temperature – tube side": "120", "Heat transfer area": "75" },
        status: "closed", awardTo: "konkan", awardCut: 0.98, justification: "Lowest evaluated cost with full technical compliance.",
        po: { stage: "closed", expectedIn: -160, lateBy: 12 },
        quotes: { konkan: { tech: 1.0, price: 0.9, warranty: 12, deliveryWk: 20, validity: 90 }, godavari: { tech: 1.02, price: 1.02, warranty: 18, deliveryWk: 22, validity: 90 }, narmada: { tech: 1.0, price: 0.93, warranty: 12, deliveryWk: 18, validity: 90 } },
      },
      {
        key: "hist2",
        title: "Slop oil storage tank T-501 (API 650, 5,000 m³)",
        category: "Storage Tank",
        type: "Fixed cone roof",
        quantity: 1, budget: 31000000, plant: "Offsites tank farm", validity: 90, start: 430,
        method: "weighted", weights: { main: { technical: 40, cost: 45, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 65, tie: 2, certs: [], spec: { "Nominal capacity": "5000", "Design temperature": "65", "Diameter": "22", "Height": "14" },
        status: "closed", awardTo: "konkan", awardCut: 0.96, justification: "Best value; field-erection crew available immediately.",
        po: { stage: "closed", expectedIn: -260, lateBy: -5 },
        quotes: { konkan: { tech: 1.0, price: 0.94, warranty: 12, deliveryWk: 30, validity: 90 }, narmada: { tech: 1.0, price: 0.97, warranty: 12, deliveryWk: 34, validity: 90 } },
      },
    ],
  },

  case2: {
    org: { name: "Meridian Specialty Chemicals Inc.", slug: "meridian-chemicals-demo", currency: "USD", rfqPrefix: "MSC", poPrefix: "MSC-PO", industry: "Specialty chemicals & polymers", location: "Baytown, Texas, USA" },
    users: [
      ["Laura Chen", "laura.chen@meridian.demo", "admin"],
      ["Marcus Hill", "marcus.hill@meridian.demo", "buyer"],
      ["Elena Petrova, PE", "elena.petrova@meridian.demo", "evaluator"],
      ["David Okafor", "david.okafor@meridian.demo", "viewer"],
    ],
    vendors: [
      { key: "lonestar", name: "Lone Star Pump Works", city: "Houston", country: "USA", certs: ["ISO 9001 (Quality)", "API Monogram", "API Spec Q1", "ATEX / IECEx"], cats: ["Centrifugal Pump", "Positive Displacement Pump", "Compressor"], year: 1979, turnover: 310000000, employees: 900, capacity: "API 610 test stand up to 3 MW", experience: "API 610 BB2/BB5 pumps for Gulf Coast refineries and chemical plants.", quality: [[91, "FAT", 0, 360], [93, "Performance guarantee test", 0, 200]] },
      { key: "apex", name: "Apex Fluid Systems", city: "Tulsa", country: "USA", certs: ["ISO 9001 (Quality)", "API Monogram"], cats: ["Centrifugal Pump", "Positive Displacement Pump", "Filters & Strainers"], year: 2006, turnover: 95000000, employees: 260, capacity: "API 610 OH/BB1 pumps up to 800 kW", experience: "Cost-competitive process pumps; strong aftermarket network.", quality: [[72, "FAT", 2, 300], [58, "Site inspection", 3, 140]] },
      { key: "northbridge", name: "Northbridge Rotating Equipment", city: "Pittsburgh", country: "USA", certs: ["ISO 9001 (Quality)", "API Monogram", "ISO 14001 (Environment)", "ISO 45001 (OH&S)"], cats: ["Centrifugal Pump", "Compressor", "Steam Turbine", "Reactor"], year: 1992, turnover: 180000000, employees: 540, capacity: "Pumps, compressors and integrally geared packages", experience: "Rotating equipment packages with long-term service agreements.", quality: [[84, "FAT", 1, 410]] },
      { key: "rheinland", name: "Rheinland Pumpen GmbH", city: "Duisburg", country: "Germany", certs: ["ISO 9001 (Quality)", "API Monogram", "PED 2014/68/EU (CE)", "ATEX / IECEx", "ISO 14001 (Environment)"], cats: ["Centrifugal Pump", "Compressor", "Reactor"], year: 1965, turnover: 520000000, employees: 1400, capacity: "BB2/BB3/BB5 pumps, hydrogen-service compressors", experience: "European chemical majors; hydrogen and high-temperature service.", quality: [] },
      { key: "coastal", name: "Coastal Industrial Supply", city: "Corpus Christi", country: "USA", certs: ["ISO 9001 (Quality)"], cats: ["Valve", "Filters & Strainers"], year: 2018, turnover: 22000000, employees: 40, capacity: "Distributor", experience: "Valves and strainers distribution.", quality: [], status: "pending" },
    ],
    rfqs: [
      {
        key: "main",
        title: "API 610 BB2 reactor feed pumps P-401 A/B",
        category: "Centrifugal Pump",
        type: "BB2 – radially split between bearings",
        description: "Two identical pumps (1 working + 1 standby) for hot hydrocarbon reactor feed at 290 °C. Dual pressurised seals (Plan 53B), motor driven, witnessed performance and NPSH test.",
        quantity: 2, budget: 1450000, plant: "Hydrogenation unit, Baytown", delivery: "Baytown site (DAP)", validity: 60, start: 95, visibility: "open",
        method: "topsis", weights: { main: { technical: 40, cost: 40, terms: 20 }, techSub: { specs: 75, qualification: 10, performance: 15 }, costTotalShare: 50 },
        threshold: 65, tie: 2.5, certs: ["API Monogram", "ISO 9001 (Quality)"], disclose: false,
        spec: { "Rated flow": "320", "Rated differential head": "145", "NPSH required": "4.5", "Motor rating": "250", "Pump efficiency at rated point": "", "Absorbed power at rated point": "" },
        status: "awarded", awardTo: "northbridge", awardCut: 1.0, justification: "Rank 1 under TOPSIS (the agreed method) and confirmed by the weighted-sum cross-check: best balance of price, terms (24-month warranty, 75-day credit) and technical compliance. Apex disqualified on the mandatory dual-seal requirement; Lone Star retained as the efficient high-technical alternative.",
        po: { stage: "commissioned", expectedIn: -20, lateBy: 9 },
        quotes: {
          lonestar: { tech: 1.04, price: 1.12, warranty: 18, deliveryWk: 32, validity: 60, extras: { "Pump efficiency at rated point": "79", "Absorbed power at rated point": "176" } },
          apex: { tech: 1.0, price: 0.86, warranty: 12, deliveryWk: 26, validity: 60, extras: { "Pump efficiency at rated point": "73", "Absorbed power at rated point": "191" }, deviateSpecs: [], noFeature: ["NPSH test"], notComply: ["Mechanical seal / API 682 flush plan"] },
          northbridge: { tech: 1.01, price: 0.95, warranty: 24, deliveryWk: 28, validity: 75, validityFlow: "accepted", credit: 75, extras: { "Pump efficiency at rated point": "77", "Absorbed power at rated point": "181" } },
          rheinland: { tech: 1.05, price: 1.08, warranty: 18, deliveryWk: 38, validity: 45, validityFlow: "proposed", extras: { "Pump efficiency at rated point": "80", "Absorbed power at rated point": "174" }, deviate: ["Governing law", "Jurisdiction"] },
        },
        messages: [
          ["vendor", "rheinland", "Our standard terms specify German law and courts in Düsseldorf. Can this be accepted?"],
          ["org", "rheinland", "Texas law and Harris County courts are required. A deviation is scored down under Terms & Conditions; rejecting these mandatory clauses would disqualify the bid."],
          ["vendor", "apex", "Can a single mechanical seal with Plan 11 be offered as an option?"],
          ["org", null, "Addendum 1: Dual pressurised seals (API 682 Plan 53B) are required for hot hydrocarbon service. Options may be offered in addition to the compliant base offer."],
        ],
        quality: [["northbridge", "FAT", "conditional", 74, 2, "Vibration at 105% speed above API 610 limit; rotor re-balanced.", 32], ["northbridge", "FAT", "pass", 90, 0, "Re-test after rotor balancing – within limits.", 25], ["northbridge", "Performance guarantee test", "pass", 92, 0, "Commissioned; guaranteed flow, head and efficiency demonstrated.", 2]],
      },
      {
        key: "reactor",
        title: "Hydrogenation reactor R-201 (2.25Cr-1Mo-V, weld overlay)",
        category: "Reactor",
        type: "Fixed-bed catalytic reactor",
        description: "Heavy-wall reactor in hydrogen service, 100% TOFD, API 941 compliant material selection.",
        quantity: 1, budget: 4200000, plant: "Hydrogenation unit", validity: 90, start: 35,
        method: "l1", weights: { main: { technical: 50, cost: 40, terms: 10 }, techSub: { specs: 80, qualification: 10, performance: 10 }, costTotalShare: 60 },
        threshold: 75, tie: 1, certs: ["ASME U Stamp"],
        spec: { "Design pressure": "120", "Design temperature": "454", "Volume / catalyst bed volume": "42" },
        status: "evaluation",
        quotes: {
          rheinland: { tech: 1.02, price: 1.05, warranty: 24, deliveryWk: 60, validity: 90 },
          northbridge: { tech: 1.0, price: 0.97, warranty: 18, deliveryWk: 56, validity: 90, noFeature: ["Hydrogen service compliance (API 941 Nelson curves)"] },
        },
      },
      {
        key: "phe",
        title: "Plate heat exchangers – solvent recovery",
        category: "Plate Heat Exchanger",
        type: "Gasketed PHE",
        quantity: 3, budget: 380000, plant: "Solvent recovery unit", validity: 60, start: 4, due: -10, visibility: "open",
        method: "weighted", weights: { main: { technical: 40, cost: 45, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 60, tie: 2, certs: [], spec: { "Heat duty": "650", "Design pressure": "10", "Design temperature": "150" },
        status: "published", quotes: {}, invite: [],
      },
      {
        key: "ct",
        title: "Cooling tower cell addition",
        category: "Cooling Tower",
        quantity: 1, budget: 900000, plant: "Utilities", validity: 60, start: 60,
        method: "weighted", weights: { main: { technical: 40, cost: 45, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 30 },
        threshold: 60, tie: 2, certs: [], spec: { "Circulating water flow": "2500" },
        status: "cancelled", quotes: {}, invite: ["northbridge"],
      },
      {
        key: "hist1",
        title: "Nitrogen compressor K-101 (oil-free screw)",
        category: "Compressor",
        type: "Oil-free screw",
        quantity: 1, budget: 620000, plant: "Utilities", validity: 60, start: 330,
        method: "topsis", weights: { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 40 },
        threshold: 65, tie: 2, certs: [], spec: { "Rated capacity": "1800", "Suction pressure": "0", "Discharge pressure": "8" },
        status: "closed", awardTo: "lonestar", awardCut: 0.97, justification: "Best technical and acceptable price.",
        po: { stage: "closed", expectedIn: -190, lateBy: -3 },
        quotes: { lonestar: { tech: 1.03, price: 0.94, warranty: 18, deliveryWk: 24, validity: 60 }, northbridge: { tech: 1.0, price: 1.0, warranty: 18, deliveryWk: 26, validity: 60 }, apex: { tech: 1.0, price: 0.97, warranty: 12, deliveryWk: 22, validity: 60 } },
      },
      {
        key: "hist2",
        title: "Additive metering pump skids (API 675)",
        category: "Positive Displacement Pump",
        type: "Diaphragm metering pump",
        quantity: 4, budget: 240000, plant: "Polymer finishing", validity: 60, start: 190,
        method: "weighted", weights: { main: { technical: 40, cost: 45, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 }, costTotalShare: 40 },
        threshold: 60, tie: 2, certs: [], spec: { "Rated capacity": "0.4", "Discharge pressure": "25" },
        status: "awarded", awardTo: "apex", awardCut: 0.95, justification: "Lowest evaluated cost; technical fully compliant.",
        po: { stage: "delivered", expectedIn: -15, lateBy: 8 },
        quotes: { apex: { tech: 1.0, price: 0.88, warranty: 12, deliveryWk: 16, validity: 60 }, lonestar: { tech: 1.02, price: 1.05, warranty: 18, deliveryWk: 18, validity: 60 } },
      },
    ],
  },
};

// --------------------------------------------------------------------------------------------
// Generators
// --------------------------------------------------------------------------------------------
function specResponse(s, p) {
  const name = s.name;
  if (p.extras && name in p.extras) return { offered: p.extras[name], compliance: "comply" };
  const req = s.required_value ?? "";
  const r = num(req);
  if (p.notComply?.includes(name)) return { offered: "Single seal, Plan 11", compliance: "not_comply", remarks: "Alternative offered" };
  if (s.rule === "boolean") return { offered: p.noFeature?.includes(name) ? "No" : "Yes", compliance: p.noFeature?.includes(name) ? "not_comply" : "comply" };
  if (s.rule === "compliance" || (s.rule === "exact" && r === null)) {
    const dev = p.deviateSpecs?.includes(name);
    return { offered: req || "As per data sheet", compliance: dev ? "deviate" : "comply", remarks: dev ? "Equivalent offered – see deviation list" : "" };
  }
  if (r === null) return { offered: "As specified", compliance: "comply" };
  let v = r;
  if (["min", "higher_better"].includes(s.rule)) v = r * p.tech;
  else if (["max", "lower_better"].includes(s.rule)) v = r / p.tech;
  const decimals = Math.abs(r) < 10 ? 2 : Math.abs(r) < 100 ? 1 : 0;
  const offered = String(Number(v.toFixed(decimals)));
  const short = ["min", "higher_better"].includes(s.rule) ? v < r : ["max", "lower_better"].includes(s.rule) ? v > r : false;
  return { offered, compliance: short ? "deviate" : p.deviateSpecs?.includes(name) ? "deviate" : "comply", remarks: short ? "Best achievable within shell envelope" : "" };
}

function termResponse(t, p) {
  const starts = (list) => (list || []).some((d) => t.title.startsWith(d));
  if (t.response_type === "accept") {
    if (starts(p.reject)) return { response: "reject", remarks: "Not acceptable" };
    if (starts(p.deviate)) return { response: "deviate", remarks: "Subject to mutual agreement – see commercial deviations" };
    return { response: "accept" };
  }
  let value = t.expected_value;
  if (t.title.startsWith("Warranty")) value = String(p.warranty ?? t.expected_value);
  if (t.title.startsWith("Delivery period")) value = String(p.deliveryWk ?? t.expected_value);
  if (t.title.startsWith("Credit period") && p.credit) value = String(p.credit);
  const v = num(value), e = num(t.expected_value);
  const ok = v === null || e === null ? true : t.response_type === "numeric_higher" ? v >= e : v <= e;
  return { response: ok ? "accept" : "deviate", value };
}

async function hashed() {
  return bcrypt.hash(randomBytes(18).toString("base64url"), 8);
}

async function audit(q, orgId, actor, action, entity, entityId, rfqId, when, details = {}) {
  await q(
    "INSERT INTO audit_logs (org_id, actor_type, actor_id, actor_name, action, entity, entity_id, rfq_id, details, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    [orgId, actor.type, actor.id, actor.name, action, entity, entityId, rfqId, JSON.stringify(details), when]
  );
}

const STAGES = ["issued", "accepted", "design_approval", "material_procurement", "fabrication", "inspection", "dispatched", "delivered", "erection", "commissioned", "closed"];
const PROGRESS = { issued: 5, accepted: 10, design_approval: 20, material_procurement: 35, fabrication: 55, inspection: 70, dispatched: 80, delivered: 88, erection: 94, commissioned: 100, closed: 100 };
const STAGE_NOTES = {
  accepted: "PO acknowledged; kick-off meeting held.",
  design_approval: "GA drawings and mechanical design calculations approved (code A).",
  material_procurement: "Plates, forgings and tubes ordered from approved sub-vendors; MTCs reviewed.",
  fabrication: "Shell rolling and nozzle welding in progress; WPS/PQR approved.",
  inspection: "Hydrotest and NDT witnessed by TPI.",
  dispatched: "Dispatched with export-worthy packing and preservation.",
  delivered: "Received at site; visual inspection OK.",
  erection: "Set on foundation, alignment and grouting complete.",
  commissioned: "Commissioned; performance guarantee test passed.",
  closed: "All documentation (MDR) received; PO closed.",
};

// --------------------------------------------------------------------------------------------
async function seedCase(q, key, def, evaluate) {
  const org = await createOrganization(q, { ...def.org, isDemo: true, demoKey: key });
  const orgId = org.id;
  const users = {};
  for (const [name, email, role] of def.users) {
    const [u] = await q("INSERT INTO users (org_id, name, email, password_hash, role) VALUES ($1,$2,$3,$4,$5) RETURNING id", [orgId, name, email, await hashed(), role]);
    users[role] = { type: "org", id: u.id, name };
  }
  const buyer = users.buyer;
  const cats = await q("SELECT id, name FROM equipment_categories WHERE org_id=$1", [orgId]);
  const catId = (n) => cats.find((c) => c.name === n)?.id ?? null;
  const vendors = {};
  for (const v of def.vendors) {
    const [row] = await q(
      `INSERT INTO vendors (org_id, company_name, email, password_hash, contact_person, phone, city, country, tax_id, year_established, annual_turnover, employees,
         manufacturing_capacity, certifications, categories, experience, status, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`,
      [orgId, v.name, `sales@${v.key}.demo`, await hashed(), "Sales Manager", "+00 000 000 000", v.city, v.country, `DEMO-${v.key.toUpperCase()}`, v.year, v.turnover, v.employees,
        v.capacity, JSON.stringify(v.certs), JSON.stringify(v.cats.map(catId).filter(Boolean)), v.experience, v.status || "approved", iso(v.status === "pending" ? 3 : 500)]
    );
    vendors[v.key] = { ...v, id: row.id };
    for (const [score, type, ncr, d] of v.quality) {
      await q(
        "INSERT INTO quality_records (org_id, vendor_id, category_id, inspection_type, result, score, ncr_count, inspector, remarks, inspected_on) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
        [orgId, row.id, catId(v.cats[0]), type, score >= 80 ? "pass" : score >= 60 ? "conditional" : "fail", score, ncr, "Third-party inspection agency", "Historical record (earlier order)", dateOnly(d)]
      );
    }
  }
  const [heads, terms] = await Promise.all([
    q("SELECT * FROM cost_head_templates WHERE org_id=$1 ORDER BY sort", [orgId]),
    q("SELECT * FROM term_templates WHERE org_id=$1 ORDER BY sort", [orgId]),
  ]);

  for (const r of def.rfqs) {
    const cid = catId(r.category);
    const tid = r.type ? (await q("SELECT id FROM equipment_types WHERE org_id=$1 AND category_id=$2 AND name=$3", [orgId, cid, r.type]))[0]?.id ?? null : null;
    const start = r.start;
    const due = r.due !== undefined ? r.due : start - 21;
    const status = r.status;
    const [rfq] = await q(
      `INSERT INTO rfqs (org_id, rfq_number, title, description, category_id, type_id, category_name, type_name, quantity, unit, plant_location, delivery_location, incoterm, currency,
         estimated_budget, required_delivery_date, bid_due_date, validity_days, status, visibility, disclose_weights, required_certifications, method, weights, tech_threshold, tie_threshold,
         created_by, created_at, updated_at, published_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'Nos',$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$27,$28) RETURNING id`,
      [orgId, `TMP-${key}-${r.key}-${Date.now()}`, r.title, r.description || null, cid, tid, r.category, r.type || null, r.quantity, r.plant || null, r.delivery || null,
        def.org.currency === "USD" ? "DAP site" : "FOR site (DAP)", def.org.currency, r.budget, dateOnly(start - 220), status === "draft" ? null : iso(due), r.validity,
        status, r.visibility || "invited", !!r.disclose, JSON.stringify(r.certs), r.method, JSON.stringify(r.weights), r.threshold, r.tie, buyer.id, iso(start), status === "draft" ? null : iso(start - 1)]
    );
    const rfqId = rfq.id;
    const year = ago(start).getFullYear();
    await q("UPDATE rfqs SET rfq_number=$2 WHERE id=$1", [rfqId, `${def.org.rfqPrefix}-${year}-${String(rfqId).padStart(4, "0")}`]);
    await audit(q, orgId, buyer, "rfq.created", "rfq", rfqId, rfqId, iso(start));
    if (status !== "draft") await audit(q, orgId, buyer, "rfq.published", "rfq", rfqId, rfqId, iso(start - 1));

    // Spec, cost and term lines (copied from the org templates, like the RFQ builder does)
    const tpl = await q("SELECT * FROM spec_templates WHERE org_id=$1 AND category_id=$2 AND (type_id IS NULL OR type_id=$3) ORDER BY sort, id", [orgId, cid, tid]);
    const specs = [];
    for (const [i, s] of tpl.entries()) {
      const required = r.spec && s.name in r.spec ? r.spec[s.name] : s.default_value;
      const [row] = await q(
        `INSERT INTO rfq_specs (rfq_id, name, unit, data_type, options, rule, required_value, weight, mandatory, standard_ref, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [rfqId, s.name, s.unit, s.data_type, JSON.stringify(s.options || []), s.rule, required || null, s.weight, s.mandatory, s.standard_ref, i]
      );
      specs.push(row);
    }
    const rHeads = [];
    for (const [i, h] of heads.entries()) {
      const [row] = await q("INSERT INTO rfq_cost_heads (rfq_id, name, description, weight, sort) VALUES ($1,$2,$3,$4,$5) RETURNING *", [rfqId, h.name, h.description, h.default_weight, i]);
      rHeads.push(row);
    }
    const rTerms = [];
    for (const [i, t] of terms.entries()) {
      let expected = t.expected_value;
      if (def.org.currency === "USD") {
        if (t.title === "Governing law") expected = "Laws of the State of Texas";
        if (t.title === "Jurisdiction") expected = "Courts of Harris County, Texas";
      }
      const [row] = await q(
        `INSERT INTO rfq_terms (rfq_id, category, title, description, expected_value, response_type, unit, weight, mandatory, loading_percent, sort) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
        [rfqId, t.category, t.title, t.description, expected, t.response_type, t.unit, t.weight, t.mandatory, t.loading_percent, i]
      );
      rTerms.push(row);
    }

    // Invitations
    const invite = r.invite ?? Object.keys(r.quotes);
    for (const vk of invite) {
      await q("INSERT INTO rfq_vendors (rfq_id, vendor_id, status, invited_at, viewed_at) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING", [rfqId, vendors[vk].id, "viewed", iso(start - 1), iso(start - 2)]);
    }

    // Quotations
    const quoteIds = {};
    for (const [vk, p] of Object.entries(r.quotes)) {
      const v = vendors[vk];
      const submittedDay = start - 6 - (Object.keys(quoteIds).length % 5);
      const costFor = (factor) =>
        rHeads.map((h, i) => {
          if (p.unquoted?.includes(h.name)) return null;
          const jitter = 1 + (((v.id * 7 + i * 13) % 11) - 5) / 100;
          return round(((r.budget * Number(h.weight)) / 100) * 0.95 * factor * jitter, def.org.currency === "USD" ? 10 : 1000);
        });
      const costs = costFor(p.price);
      const total = costs.reduce((a, c) => a + (c ?? 0), 0);
      const agreed = p.validity === r.validity || p.validityFlow === "accepted";
      let validityStatus = agreed ? "agreed" : p.validityFlow === "countered" ? "countered" : p.validityFlow === "countered-accepted" ? "agreed" : "proposed";
      const agreedDays = p.validityFlow === "countered-accepted" ? p.orgDays : agreed ? p.validity : null;
      const qStatus = p.draft ? "draft" : "submitted";
      const [qt] = await q(
        `INSERT INTO quotations (rfq_id, vendor_id, revision, status, currency, total_amount, delivery_weeks, validity_days_vendor, validity_days_org, validity_days_agreed, validity_status,
           valid_until, technical_notes, commercial_notes, submitted_at, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$16) RETURNING id`,
        [rfqId, v.id, p.draft ? 0 : 1 + (p.revisions?.length ?? 0), qStatus, def.org.currency, total, p.deliveryWk, p.validity, p.orgDays ?? null, agreedDays, validityStatus,
          agreedDays && !p.draft ? dateOnly(submittedDay - agreedDays) : null, "Offer as per data sheet and RFQ; deviations listed against each item.", `Prices ${def.org.currency === "USD" ? "DAP Baytown" : "FOR site"}, excluding taxes.`, p.draft ? null : iso(submittedDay), iso(submittedDay + 2)]
      );
      quoteIds[vk] = qt.id;
      for (const s of specs) {
        const resp = specResponse(s, p);
        await q("INSERT INTO quote_specs (quotation_id, spec_id, offered_value, compliance, remarks) VALUES ($1,$2,$3,$4,$5)", [qt.id, s.id, resp.offered, resp.compliance, resp.remarks || null]);
      }
      for (const [i, h] of rHeads.entries()) await q("INSERT INTO quote_costs (quotation_id, cost_head_id, amount) VALUES ($1,$2,$3)", [qt.id, h.id, costs[i]]);
      for (const t of rTerms) {
        const resp = termResponse(t, p);
        await q("INSERT INTO quote_terms (quotation_id, term_id, response, value, remarks) VALUES ($1,$2,$3,$4,$5)", [qt.id, t.id, resp.response, resp.value ?? null, resp.remarks || null]);
      }
      if (!p.draft) {
        const revs = [...(p.revisions || []), p.price];
        for (const [i, f] of revs.entries()) {
          const t = costFor(f).reduce((a, c) => a + (c ?? 0), 0);
          await q("INSERT INTO quotation_revisions (quotation_id, revision, total_amount, snapshot, created_at) VALUES ($1,$2,$3,$4,$5)", [qt.id, i + 1, t, JSON.stringify({ price_factor: f }), iso(submittedDay + (revs.length - 1 - i) * 3)]);
          await audit(q, orgId, { type: "vendor", id: v.id, name: v.name }, i === 0 ? "quotation.submitted" : "quotation.revised", "quotation", qt.id, rfqId, iso(submittedDay + (revs.length - 1 - i) * 3), { total: t });
        }
        await q("UPDATE rfq_vendors SET status='submitted' WHERE rfq_id=$1 AND vendor_id=$2", [rfqId, v.id]);
        if (p.validityFlow === "countered-accepted" || p.validityFlow === "countered") {
          await audit(q, orgId, buyer, "quotation.validity_counter", "quotation", qt.id, rfqId, iso(submittedDay - 1), { days: p.orgDays });
          if (p.validityFlow === "countered-accepted") await audit(q, orgId, { type: "vendor", id: v.id, name: v.name }, "quotation.vendor_validity_accept", "quotation", qt.id, rfqId, iso(submittedDay - 2), { days: p.orgDays });
        }
      }
      if (p.override) {
        for (const [specName, [score, comment]] of Object.entries(p.override)) {
          const s = specs.find((x) => x.name === specName);
          if (!s) continue;
          await q("UPDATE quote_specs SET eval_score=$3, eval_comment=$4 WHERE quotation_id=$1 AND spec_id=$2", [qt.id, s.id, score, comment]);
          await audit(q, orgId, users.evaluator, "evaluation.score_override", "spec", s.id, rfqId, iso(due - 3), { quotation_id: qt.id, score, comment });
        }
      }
    }
    for (const [mi, [who, vk, body]] of (r.messages || []).entries()) {
      const vid = vk ? vendors[vk].id : null;
      const name = who === "org" ? buyer.name : vendors[vk].name;
      await q("INSERT INTO rfq_messages (rfq_id, vendor_id, sender_type, sender_name, body, created_at) VALUES ($1,$2,$3,$4,$5,$6)", [rfqId, vid, who, name, body, iso(start - 3 - mi * 1.5)]);
    }
    if (["evaluation", "awarded", "closed"].includes(status)) await audit(q, orgId, buyer, "rfq.close_bidding", "rfq", rfqId, rfqId, iso(due));

    // Award + purchase order
    if (r.awardTo && ["awarded", "closed"].includes(status)) {
      const awardDay = due - 7;
      let snapshot = null;
      if (evaluate) {
        try {
          snapshot = await evaluationSnapshot(q, rfqId, evaluate, buyer.name, awardDay);
        } catch (e) {
          console.warn("[demo] snapshot skipped:", e.message);
        }
      }
      const winQ = quoteIds[r.awardTo];
      await q("UPDATE rfqs SET status=$2, awarded_quotation_id=$3, award_justification=$4, evaluation_snapshot=$5, awarded_at=$6 WHERE id=$1", [rfqId, status, winQ, r.justification, snapshot ? JSON.stringify(snapshot) : null, iso(awardDay)]);
      await q("UPDATE quotations SET status = CASE WHEN id=$2 THEN 'awarded' ELSE 'not_awarded' END WHERE rfq_id=$1 AND status='submitted'", [rfqId, winQ]);
      const total = Number((await q("SELECT total_amount FROM quotations WHERE id=$1", [winQ]))[0].total_amount);
      const amount = round(total * (r.awardCut ?? 1), def.org.currency === "USD" ? 10 : 1000);
      const [po] = await q(
        `INSERT INTO purchase_orders (org_id, po_number, rfq_id, quotation_id, vendor_id, category_id, title, amount, currency, status, progress, expected_delivery, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'issued',5,$10,$11,$11) RETURNING id`,
        [orgId, `TMP-PO-${rfqId}`, rfqId, winQ, vendors[r.awardTo].id, cid, r.title, amount, def.org.currency, ago(-(r.po?.expectedIn ?? 90)).toISOString().slice(0, 10), iso(awardDay)]
      );
      await q("UPDATE purchase_orders SET po_number=$2 WHERE id=$1", [po.id, `${def.org.poPrefix}-${ago(awardDay).getFullYear()}-${String(po.id).padStart(4, "0")}`]);
      await audit(q, orgId, buyer, "rfq.awarded", "rfq", rfqId, rfqId, iso(awardDay), { vendor: vendors[r.awardTo].name, amount, po_id: po.id });
      const target = STAGES.indexOf(r.po?.stage || "issued");
      const expectedDay = -(r.po?.expectedIn ?? 90);
      const deliveredDay = expectedDay - (r.po?.lateBy ?? 0);
      for (let i = 0; i <= target; i++) {
        const st = STAGES[i];
        const deliveredIdx = STAGES.indexOf("delivered");
        let day;
        if (i <= deliveredIdx) day = awardDay - ((awardDay - Math.max(deliveredDay, 1)) * i) / Math.max(deliveredIdx, 1);
        else day = Math.max(deliveredDay - (i - deliveredIdx) * 6, 0.5);
        if (target < deliveredIdx) day = awardDay - ((awardDay - 2) * i) / Math.max(target, 1);
        const actor = i % 3 === 2 ? { type: "vendor", name: vendors[r.awardTo].name } : { type: "org", name: buyer.name };
        await q("INSERT INTO po_events (po_id, status, progress, note, actor_type, actor_name, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)", [po.id, st, PROGRESS[st], i === 0 ? "PO issued against " + r.title : STAGE_NOTES[st], actor.type, actor.name, iso(day)]);
      }
      const reached = STAGES[target];
      const deliveredIdx = STAGES.indexOf("delivered");
      await q("UPDATE purchase_orders SET status=$2, progress=$3, delivered_on=$4 WHERE id=$1", [po.id, reached, PROGRESS[reached], target >= deliveredIdx ? dateOnly(Math.max(deliveredDay, 1)) : null]);
      for (const [vk, type, result, score, ncr, remarks, d] of r.quality || []) {
        await q(
          "INSERT INTO quality_records (org_id, vendor_id, po_id, category_id, inspection_type, result, score, ncr_count, inspector, remarks, inspected_on) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
          [orgId, vendors[vk].id, po.id, cid, type, result, score, ncr, users.evaluator.name, remarks, dateOnly(d)]
        );
      }
      if (!r.quality && target >= STAGES.indexOf("inspection")) {
        await q(
          "INSERT INTO quality_records (org_id, vendor_id, po_id, category_id, inspection_type, result, score, ncr_count, inspector, remarks, inspected_on) VALUES ($1,$2,$3,$4,'Hydrotest','pass',$5,0,$6,$7,$8)",
          [orgId, vendors[r.awardTo].id, po.id, cid, 89, users.evaluator.name, "Witnessed hydrotest – no leaks; NDT reports reviewed.", dateOnly(Math.max(deliveredDay + 10, 2))]
        );
      }
      if (r.po?.stage === "fabrication") {
        await q(
          "INSERT INTO quality_records (org_id, vendor_id, po_id, category_id, inspection_type, result, score, ncr_count, inspector, remarks, inspected_on) VALUES ($1,$2,$3,$4,'Stage inspection','pass',91,0,$5,$6,$7)",
          [orgId, vendors[r.awardTo].id, po.id, cid, users.evaluator.name, "Tube-to-tubesheet weld mock-up and long-seam RT accepted.", dateOnly(4)]
        );
      }
    }
  }
  await audit(q, orgId, users.admin, "setup.demo_seeded", "organization", orgId, null, iso(0.2));
  return org;
}

// Mirrors lib/evaluation.ts so the award snapshot matches what the app shows
async function evaluationSnapshot(q, rfqId, evaluate, by, awardDay) {
  const [rfq] = await q("SELECT * FROM rfqs WHERE id=$1", [rfqId]);
  const specs = (await q("SELECT * FROM rfq_specs WHERE rfq_id=$1 ORDER BY sort", [rfqId])).map((s) => ({ ...s, weight: Number(s.weight) }));
  const heads = (await q("SELECT * FROM rfq_cost_heads WHERE rfq_id=$1 ORDER BY sort", [rfqId])).map((h) => ({ ...h, weight: Number(h.weight) }));
  const terms = (await q("SELECT * FROM rfq_terms WHERE rfq_id=$1 ORDER BY sort", [rfqId])).map((t) => ({ ...t, weight: Number(t.weight), loading_percent: Number(t.loading_percent) }));
  const quotes = await q("SELECT qt.*, v.company_name, v.certifications FROM quotations qt JOIN vendors v ON v.id=qt.vendor_id WHERE qt.rfq_id=$1 AND qt.status='submitted'", [rfqId]);
  const inputs = [];
  for (const qt of quotes) {
    const [qs, qc, qtm, perf] = await Promise.all([
      q("SELECT * FROM quote_specs WHERE quotation_id=$1", [qt.id]),
      q("SELECT * FROM quote_costs WHERE quotation_id=$1", [qt.id]),
      q("SELECT * FROM quote_terms WHERE quotation_id=$1", [qt.id]),
      q("SELECT AVG(score)::float AS a FROM quality_records WHERE vendor_id=$1", [qt.vendor_id]),
    ]);
    const s = {}, c = {}, t = {};
    qs.forEach((r) => (s[r.spec_id] = { offered_value: r.offered_value, compliance: r.compliance, eval_score: r.eval_score === null ? null : Number(r.eval_score) }));
    qc.forEach((r) => (c[r.cost_head_id] = r.amount === null ? null : Number(r.amount)));
    qtm.forEach((r) => (t[r.term_id] = { response: r.response, value: r.value, eval_score: r.eval_score === null ? null : Number(r.eval_score) }));
    inputs.push({ id: qt.id, vendor_id: qt.vendor_id, vendor_name: qt.company_name, specs: s, costs: c, terms: t, certifications: qt.certifications || [], performance: perf[0]?.a ?? null, delivery_weeks: Number(qt.delivery_weeks), validity_expired: false });
  }
  const w = rfq.weights || {};
  const cfg = {
    main: w.main, techSub: w.techSub, costTotalShare: Number(w.costTotalShare ?? 30), method: rfq.method, techThreshold: Number(rfq.tech_threshold), tieThreshold: Number(rfq.tie_threshold),
    tieBreakers: rfq.tie_breakers, requiredCerts: rfq.required_certifications || [], strictMandatory: rfq.strict_mandatory, excludeExpired: rfq.exclude_expired,
  };
  const res = evaluate(cfg, specs, heads, terms, inputs);
  return {
    at: ago(awardDay).toISOString(),
    by,
    config: res.config,
    results: res.results.map((r) => ({ quotationId: r.quotationId, vendorId: r.vendorId, vendorName: r.vendorName, rank: r.rank, technical: r.technical, cost: r.cost, terms: r.terms, score: r.score, weighted: r.weighted, topsis: r.topsis, l1: r.l1, quotedTotal: r.quotedTotal, evaluatedTotal: r.evaluatedTotal, qualified: r.qualified, disqualReasons: r.disqualReasons })),
    ties: res.ties,
    recommendation: res.recommendation,
  };
}

export const DEMO_KEYS = Object.keys(CASES);

export async function ensureDemoOrganizations(q, { reset = false } = {}) {
  let evaluate = null;
  try {
    ({ evaluate } = await import("../lib/scoring.ts"));
  } catch {
    evaluate = null;
  }
  for (const key of DEMO_KEYS) {
    const existing = (await q("SELECT id FROM organizations WHERE demo_key=$1", [key]))[0];
    if (existing && !reset) continue;
    if (existing) {
      await q("DELETE FROM quotations WHERE vendor_id IN (SELECT id FROM vendors WHERE org_id=$1)", [existing.id]);
      await q("DELETE FROM organizations WHERE id=$1", [existing.id]);
    }
    const t0 = Date.now();
    const org = await seedCase(q, key, CASES[key], evaluate);
    console.log(`[migrate] seeded demo organization ${key} → ${org.name} (${Date.now() - t0} ms)`);
  }
}
