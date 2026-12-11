import Link from "next/link";
import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";

const POINTS = {
  org: ["Spec sheets pre-filled from API / ASME / TEMA templates", "Technical, P2P cost and T&C scored automatically", "Ties, trade-offs and sensitivity explained", "PO tracking through to commissioning"],
  vendor: ["One login for every buyer you supply", "Structured quotations with revisions", "Clarifications and validity negotiation", "Post progress on your purchase orders"],
};

export default function AuthLayout({ title, subtitle, children, footer, tone = "org" }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode; tone?: "org" | "vendor" }) {
  const vendor = tone === "vendor";
  return (
    <div className="relative min-h-screen overflow-hidden bg-slate-950">
      <div className={`pointer-events-none absolute inset-0 ${vendor ? "bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.35),transparent_55%)]" : "bg-[radial-gradient(ellipse_at_top_left,rgba(20,163,139,0.35),transparent_55%)]"}`} />
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:48px_48px]" />
      <div className="relative mx-auto grid min-h-screen max-w-6xl items-center gap-10 px-4 py-10 lg:grid-cols-2">
        <div className="hidden lg:block">
          <Link href="/" className="flex items-center gap-2.5 text-white">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-sm font-bold shadow-lg ${vendor ? "bg-gradient-to-br from-indigo-400 to-indigo-600" : "bg-gradient-to-br from-brand-500 to-brand-700"}`}>VS</span>
            <span className="text-lg font-semibold">VendorSelect</span>
          </Link>
          <h2 className="mt-10 text-3xl font-bold leading-tight text-white">{vendor ? "Supplier portal" : "Procurement portal"}</h2>
          <p className="mt-3 max-w-md text-slate-400">{vendor ? "Respond to RFQs from the chemical and petrochemical companies you supply, and keep them updated." : "Vendor selection and procure-to-pay tracking for chemical, petrochemical and refinery equipment."}</p>
          <ul className="mt-8 space-y-3">
            {POINTS[tone].map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-slate-300"><CheckCircle2 className={`h-5 w-5 ${vendor ? "text-indigo-400" : "text-brand-400"}`} />{p}</li>
            ))}
          </ul>
        </div>
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-6 flex items-center justify-center gap-2 text-white lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-sm font-bold">VS</span>
            <span className="font-semibold">VendorSelect</span>
          </Link>
          <div className="rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <h1 className="text-xl font-semibold tracking-tight text-ink">{title}</h1>
            <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>
            {children}
          </div>
          {footer && <div className="mt-5 text-center text-sm text-slate-400">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
