import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ title, subtitle, children, footer, tone = "org" }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode; tone?: "org" | "vendor" }) {
  return (
    <div className={`flex min-h-screen items-center justify-center px-4 py-10 ${tone === "org" ? "bg-gradient-to-br from-brand-900 to-slate-900" : "bg-gradient-to-br from-slate-800 to-indigo-950"}`}>
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2 text-white">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 text-sm font-bold">VS</div>
          <span className="font-semibold">VendorSelect</span>
        </Link>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h1 className="text-lg font-semibold text-ink">{title}</h1>
          <p className="mb-5 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
        </div>
        {footer && <div className="mt-4 text-center text-sm text-slate-300">{footer}</div>}
      </div>
    </div>
  );
}
