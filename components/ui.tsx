import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";

export function PageHeader({ title, subtitle, actions, back }: { title: ReactNode; subtitle?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="mb-1 inline-block text-xs font-medium text-brand-700 hover:underline">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-xl font-semibold text-ink sm:text-2xl">{title}</h1>
        {subtitle && <div className="mt-1 text-sm text-slate-500">{subtitle}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className, bodyClass }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={clsx("card", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      <div className={clsx("p-4", bodyClass)}>{children}</div>
    </section>
  );
}

const tones: Record<string, string> = {
  gray: "bg-slate-100 text-slate-700",
  green: "bg-emerald-100 text-emerald-800",
  blue: "bg-sky-100 text-sky-800",
  amber: "bg-amber-100 text-amber-800",
  red: "bg-rose-100 text-rose-800",
  violet: "bg-violet-100 text-violet-800",
  teal: "bg-brand-100 text-brand-800",
};

export function statusTone(status?: string | null): string {
  switch (status) {
    case "approved": case "submitted": case "agreed": case "pass": case "commissioned": case "closed": case "awarded": case "accept": case "comply":
      return "green";
    case "published": case "issued": case "accepted": case "open": case "viewed":
      return "blue";
    case "evaluation": case "pending": case "proposed": case "countered": case "conditional": case "deviate": case "invited": case "draft":
      return "amber";
    case "rejected": case "blacklisted": case "fail": case "cancelled": case "withdrawn": case "not_awarded": case "expired": case "reject": case "not_comply": case "suspended": case "declined":
      return "red";
    default:
      return "gray";
  }
}

export function Badge({ children, tone = "gray", className }: { children: ReactNode; tone?: string; className?: string }) {
  return <span className={clsx("chip", tones[tone] ?? tones.gray, className)}>{children}</span>;
}

export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return null;
  return <Badge tone={statusTone(status)}>{status.replace(/_/g, " ")}</Badge>;
}

export function Stat({ label, value, hint, icon, tone = "teal" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: string }) {
  return (
    <div className="card flex items-start gap-3 p-4">
      {icon && <div className={clsx("rounded-lg p-2", tones[tone])}>{icon}</div>}
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
        <div className="mt-0.5 truncate text-xl font-semibold text-ink">{value}</div>
        {hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, hint, action }: { title: string; hint?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
      <div className="text-sm font-medium text-slate-700">{title}</div>
      {hint && <div className="mt-1 max-w-md text-sm text-slate-500">{hint}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Progress({ value, tone = "brand" }: { value: number; tone?: "brand" | "amber" | "red" }) {
  const v = Math.max(0, Math.min(100, value || 0));
  const color = tone === "amber" ? "bg-amber-500" : tone === "red" ? "bg-rose-500" : "bg-brand-500";
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div className={clsx("h-full rounded-full", color)} style={{ width: `${v}%` }} />
    </div>
  );
}

export function ScorePill({ value }: { value: number | null | undefined }) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return <span className="text-slate-400">—</span>;
  const v = Number(value);
  const tone = v >= 80 ? "green" : v >= 60 ? "blue" : v >= 40 ? "amber" : "red";
  return <Badge tone={tone}>{v.toFixed(1)}</Badge>;
}

export function Tabs({ tabs, active, base }: { tabs: { key: string; label: ReactNode }[]; active: string; base: string }) {
  return (
    <div className="no-print -mx-4 mb-5 overflow-x-auto border-b border-slate-200 px-4 sm:mx-0 sm:px-0">
      <nav className="flex min-w-max gap-1">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`${base}?tab=${t.key}`}
            scroll={false}
            className={clsx(
              "border-b-2 px-3 py-2 text-sm font-medium",
              active === t.key ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function KV({ items }: { items: [ReactNode, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:gap-x-6 lg:grid-cols-3">
      {items.map(([k, v], i) => (
        <div key={i} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{k}</dt>
          <dd className="mt-0.5 break-words text-sm text-slate-800">{v ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
