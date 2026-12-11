// Narrative for the two case-study organizations (data itself lives in the demo orgs).
export type CaseNarrative = {
  key: "case1" | "case2";
  number: number;
  mainTitle: string;
  eyebrow: string;
  headline: string;
  summary: string;
  challenge: string[];
  objectives: string[];
  demonstrates: { t: string; d: string }[];
  takeaways: string[];
  accent: string;
};

export const CASE_STUDIES: Record<string, CaseNarrative> = {
  case1: {
    key: "case1",
    number: 1,
    mainTitle: "Crude preheat exchangers E-101 A/B – CDU-2 revamp",
    eyebrow: "Case study 1 · Refinery turnaround · Static equipment",
    headline: "Two crude preheat exchangers, five bidders, a close finish settled on technical merit.",
    summary:
      "Kaveri Refining & Petrochemicals had to replace two fouled TEMA AES exchangers in its crude unit during a fixed turnaround window. The buying team needed a decision engineering, finance and legal could all sign off on.",
    challenge: [
      "Sour crude service (NACE MR0103) with tight design-pressure and duty requirements on both shell and tube side.",
      "Bids ranged from a low-cost local fabricator to a premium Middle-East supplier, with different cost structures, warranties and validity periods.",
      "The two strongest bids ended up less than two points apart, and procurement needed a rule-based, auditable way to break the tie.",
    ],
    objectives: ["Full compliance with API 660 / TEMA R / ASME VIII", "Delivery inside the turnaround window", "Lowest total landed P2P cost", "No weakening of liability and LD protection"],
    demonstrates: [
      { t: "Spec template auto-filled", d: "17 API 660 / TEMA parameters loaded for the chosen exchanger type, with required values, scoring rules and mandatory flags." },
      { t: "Weighted sum (QCBS)", d: "Technical 45 · Cost 40 · T&C 15, with technical split into spec compliance, certifications and past quality." },
      { t: "Mandatory disqualification", d: "Narmada's offer fell below the required duty and design pressures, so it was disqualified automatically." },
      { t: "Technical cut-off", d: "Deccan scored below the 75-point technical threshold and was not ranked commercially (two-envelope practice)." },
      { t: "Price loading", d: "Gulf Thermal left spares unpriced, so that head was loaded at the highest competing price. Legal deviations added loading %." },
      { t: "Tie band + tie-breaker", d: "Konkan scored slightly above Godavari, but inside the 2-point tie band. The technical tie-breaker put Godavari first." },
      { t: "Validity negotiation", d: "Konkan proposed 60 days; the buyer countered with 75 days and the vendor accepted. Gulf's 120-day proposal is still pending." },
      { t: "Revision / BAFO", d: "Godavari submitted a best-and-final offer (R2) that brought its price down by about 6%." },
      { t: "Evaluator override", d: "A heavier tube gauge was accepted by process engineering. The override is recorded with its reason in the audit trail." },
      { t: "PO in fabrication", d: "The award issued a PO that is now moving through design approval, material procurement and fabrication, with a stage inspection logged." },
    ],
    takeaways: [
      "The tie-breaker rule was agreed before bids opened, so the close result did not lead to an argument.",
      "Price loading stopped an incomplete offer from looking artificially cheap.",
      "Past quality scores from earlier orders fed directly into the technical score.",
    ],
    accent: "from-brand-500 to-emerald-600",
  },
  case2: {
    key: "case2",
    number: 2,
    mainTitle: "API 610 BB2 reactor feed pumps P-401 A/B",
    eyebrow: "Case study 2 · Specialty chemicals · Rotating equipment",
    headline: "Hot hydrocarbon pumps on an open RFQ, ranked by TOPSIS and verified at the test stand.",
    summary:
      "Meridian Specialty Chemicals ran an open RFQ for two API 610 BB2 pumps at 290 °C. Rotating-equipment engineers wanted a strong technical offer, while the plant controller was watching the price and the legal team would not move on governing law.",
    challenge: [
      "Dual pressurised seals (API 682 Plan 53B) are mandatory for hot hydrocarbon service.",
      "One bidder offered the best technical package at the highest price, another the lowest price on a non-compliant seal plan, and a third the best commercial terms.",
      "A European bidder proposed its home-country law and a shorter quotation validity.",
    ],
    objectives: ["API 610 compliant, witnessed performance and NPSH tests", "Balanced technical / price / terms decision", "Texas law and Harris County courts", "Close the quality loop after FAT"],
    demonstrates: [
      { t: "Open RFQ", d: "Any approved supplier registered for centrifugal pumps could bid, not only invited vendors." },
      { t: "TOPSIS ranking", d: "Bids were ranked by closeness to an ideal vendor across technical score, evaluated cost and T&C (40 / 40 / 20)." },
      { t: "Mandatory seal plan", d: "Apex declared its seal plan non-compliant, so it was disqualified even though it was the cheapest bid." },
      { t: "Legal deviations", d: "Rheinland deviated on governing law and jurisdiction, which pulled down its T&C score; a deviation is flagged for review before award." },
      { t: "Method cross-check", d: "Weighted sum, TOPSIS and L1 ranks are shown side by side so stakeholders can see whether the decision depends on the method." },
      { t: "Efficient alternatives", d: "Lone Star stays on the Pareto frontier with the best technical package. It is the fallback if the winner fails." },
      { t: "FAT → NCR → re-test", d: "Vibration exceeded API 610 limits at FAT (conditional result, 2 NCRs). After re-balancing it passed, and the commissioning test met the guarantees." },
      { t: "Quality feeds the future", d: "These inspection scores become part of the past-performance score in the next RFQ for this vendor." },
      { t: "L1 evaluation", d: "A second RFQ for a hydrogenation reactor uses the L1 method with a high technical cut-off (API 941 hydrogen service)." },
      { t: "Lifecycle variety", d: "Published, in evaluation, awarded, delivered, commissioned, closed and cancelled RFQs all sit in one workspace." },
    ],
    takeaways: [
      "TOPSIS rewarded balance: a bid that is very good everywhere can beat one that is best in a single area.",
      "Mandatory items keep a low price from overriding safety-critical requirements.",
      "The FAT failure and its fix became measurable vendor history instead of a lost email thread.",
    ],
    accent: "from-indigo-500 to-violet-600",
  },
};
