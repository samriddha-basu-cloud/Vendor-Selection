export function money(v: unknown, currency = "INR") {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !Number.isFinite(n)) return "—";
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString()}`;
  }
}

export function compact(v: unknown) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

export function date(v: unknown) {
  if (!v) return "—";
  const d = new Date(v as string);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function dateTime(v: unknown) {
  if (!v) return "—";
  const d = new Date(v as string);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function daysBetween(a: unknown, b: unknown) {
  const d1 = new Date(a as string).getTime();
  const d2 = new Date(b as string).getTime();
  if (!Number.isFinite(d1) || !Number.isFinite(d2)) return null;
  return Math.round((d2 - d1) / 86_400_000);
}

export const fx = (n: unknown, d = 1) => {
  const v = Number(n);
  return Number.isFinite(v) ? v.toFixed(d) : "—";
};

export const PO_STAGES = [
  { key: "issued", label: "PO issued", progress: 5 },
  { key: "accepted", label: "PO accepted", progress: 10 },
  { key: "design_approval", label: "Drawings / design approved", progress: 20 },
  { key: "material_procurement", label: "Material procurement", progress: 35 },
  { key: "fabrication", label: "Fabrication", progress: 55 },
  { key: "inspection", label: "Inspection & testing (FAT)", progress: 70 },
  { key: "dispatched", label: "Dispatched", progress: 80 },
  { key: "delivered", label: "Delivered at site", progress: 88 },
  { key: "erection", label: "Erection & installation", progress: 94 },
  { key: "commissioned", label: "Commissioned", progress: 100 },
  { key: "closed", label: "Closed", progress: 100 },
] as const;

export const stageLabel = (k: string) => PO_STAGES.find((s) => s.key === k)?.label ?? k;

export const RULE_LABELS: Record<string, string> = {
  min: "Offer ≥ required",
  max: "Offer ≤ required",
  exact: "Must match",
  higher_better: "Higher is better (relative)",
  lower_better: "Lower is better (relative)",
  boolean: "Yes / No",
  compliance: "Compliance statement",
};

export const TERM_TYPE_LABELS: Record<string, string> = {
  accept: "Accept / Deviate / Reject",
  numeric_higher: "Number – higher is better",
  numeric_lower: "Number – lower is better",
};

export const TERM_CATEGORIES: Record<string, string> = {
  general: "General",
  commercial: "Commercial",
  legal: "Legal",
  hse: "HSE & Statutory",
};
