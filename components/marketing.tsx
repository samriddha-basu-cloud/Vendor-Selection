import Link from "next/link";
import type { ReactNode } from "react";
import { Menu } from "lucide-react";

const LINKS = [
  { href: "/case-studies/case1", label: "Case study 1" },
  { href: "/case-studies/case2", label: "Case study 2" },
  { href: "/why", label: "Why VendorSelect" },
  { href: "/vendor", label: "Supplier portal" },
];

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-lg shadow-brand-900/30">VS</span>
      <span className={`text-[15px] font-semibold tracking-tight ${light ? "text-white" : "text-ink"}`}>VendorSelect</span>
    </Link>
  );
}

export function MarketingNav({ dark = true, signedIn }: { dark?: boolean; signedIn?: boolean }) {
  const text = dark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-ink";
  return (
    <header className={`sticky top-0 z-40 border-b backdrop-blur-md ${dark ? "border-white/10 bg-slate-950/70" : "border-slate-200 bg-white/80"}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
        <Logo light={dark} />
        <nav className="hidden items-center gap-6 text-sm lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={text}>{l.label}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 sm:flex">
          {signedIn ? (
            <Link href="/dashboard" className="btn-primary btn-sm">Open dashboard</Link>
          ) : (
            <>
              <Link href="/login" className={`btn-sm rounded-lg px-3 py-1.5 text-sm font-medium ${dark ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"}`}>Sign in</Link>
              <Link href="/signup" className="btn-primary btn-sm">Create organization</Link>
            </>
          )}
        </div>
        <details className="relative lg:hidden">
          <summary className={`flex cursor-pointer list-none items-center rounded-lg p-2 ${dark ? "text-white hover:bg-white/10" : "text-slate-700 hover:bg-slate-100"}`} aria-label="Menu">
            <Menu className="h-5 w-5" />
          </summary>
          <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-xl">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="block px-4 py-2.5 text-slate-700 hover:bg-slate-50">{l.label}</Link>
            ))}
            <div className="my-1 border-t border-slate-100" />
            {signedIn ? (
              <Link href="/dashboard" className="block px-4 py-2.5 font-medium text-brand-700">Open dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="block px-4 py-2.5 text-slate-700 hover:bg-slate-50">Sign in</Link>
                <Link href="/signup" className="block px-4 py-2.5 font-medium text-brand-700 hover:bg-slate-50">Create organization</Link>
              </>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-slate-500">Technical-commercial vendor selection and procure-to-pay tracking for chemical, petrochemical, refinery and gas processing plants.</p>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Explore</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-slate-600 hover:text-ink" href="/case-studies/case1">Case 1 – Refinery heat exchangers</Link></li>
            <li><Link className="text-slate-600 hover:text-ink" href="/case-studies/case2">Case 2 – Specialty chemical pumps</Link></li>
            <li><Link className="text-slate-600 hover:text-ink" href="/why">How it compares</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Portals</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-slate-600 hover:text-ink" href="/login">Procurement portal</Link></li>
            <li><Link className="text-slate-600 hover:text-ink" href="/vendor">Supplier portal</Link></li>
            <li><Link className="text-slate-600 hover:text-ink" href="/signup">Create an organization</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Standards built in</div>
          <p className="mt-3 text-sm text-slate-500">API 610 · 650 · 660 · 661 · 617 · 560 · ASME VIII · B31.3 · B16.34 · TEMA · ASTM A516/A106/A179 · NACE MR0103 · IEC 60079</p>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">Case-study companies, people and figures are fictional and for demonstration only.</div>
    </footer>
  );
}

export function SectionTitle({ eyebrow, title, sub, center }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}>
      {eyebrow && <div className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-600">{eyebrow}</div>}
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{title}</h2>
      {sub && <p className="mt-3 text-base text-slate-600">{sub}</p>}
    </div>
  );
}
