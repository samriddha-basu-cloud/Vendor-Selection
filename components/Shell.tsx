"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { LogOut, Menu, X, Eye } from "lucide-react";

export type NavItem = { href: string; label: string; icon: ReactNode; group?: string };

export default function Shell({
  nav,
  user,
  children,
  brand,
  logoutUrl,
  afterLogout,
  tone = "org",
  demo,
}: {
  nav: NavItem[];
  user: { name: string; sub: string };
  children: ReactNode;
  brand: { title: string; tag: string };
  logoutUrl: string;
  afterLogout: string;
  tone?: "org" | "vendor";
  demo?: { label: string; caseKey: string | null };
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  async function logout() {
    await fetch(logoutUrl, { method: "POST" });
    router.push(demo?.caseKey ? `/case-studies/${demo.caseKey}` : afterLogout);
    router.refresh();
  }
  const active = (href: string) => path === href || path.startsWith(href + "/");
  const groups = Array.from(new Set(nav.map((n) => n.group || "")));
  const vendor = tone === "vendor";
  const initials = user.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  const sidebar = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-2.5 px-5 pb-4 pt-5">
        <div className={clsx("flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold text-white shadow-lg", vendor ? "bg-gradient-to-br from-indigo-400 to-indigo-600" : "bg-gradient-to-br from-brand-500 to-brand-700")}>VS</div>
        <div className="min-w-0">
          <div className="text-sm font-semibold tracking-tight text-white">{brand.title}</div>
          <div className="truncate text-[11px] text-slate-400" title={brand.tag}>{brand.tag}</div>
        </div>
      </Link>
      <nav className="flex-1 overflow-y-auto px-3 pb-3">
        {groups.map((g) => (
          <div key={g || "main"} className="mb-3">
            {g && <div className="px-3 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">{g}</div>}
            <div className="space-y-0.5">
              {nav.filter((n) => (n.group || "") === g).map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className={clsx(
                    "group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition",
                    active(n.href)
                      ? vendor ? "bg-indigo-500/15 font-medium text-white ring-1 ring-inset ring-indigo-400/30" : "bg-brand-500/15 font-medium text-white ring-1 ring-inset ring-brand-400/30"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  )}
                >
                  <span className={clsx("h-4 w-4 shrink-0 [&>svg]:h-4 [&>svg]:w-4", active(n.href) ? (vendor ? "text-indigo-300" : "text-brand-300") : "text-slate-500 group-hover:text-slate-300")}>{n.icon}</span>
                  {n.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-xl bg-white/5 p-3 ring-1 ring-inset ring-white/10">
        <div className="flex items-center gap-2.5">
          <div className={clsx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white", vendor ? "bg-indigo-500/40" : "bg-brand-500/40")}>{initials}</div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-white">{user.name}</div>
            <div className="truncate text-[11px] capitalize text-slate-400">{user.sub}</div>
          </div>
        </div>
        <button onClick={logout} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 py-1.5 text-xs text-slate-300 transition hover:bg-white/10 hover:text-white">
          <LogOut className="h-3.5 w-3.5" /> {demo ? "Exit demo" : "Sign out"}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-64 shrink-0 bg-slate-950 lg:fixed lg:inset-y-0 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-slate-950 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="min-w-0 flex-1 lg:pl-64">
        <header className="app-header sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
            <button onClick={() => setOpen(!open)} className="btn-ghost btn-sm lg:hidden" aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-ink">{brand.tag}</div>
            </div>
            {demo && <span className="chip hidden bg-amber-100 text-amber-800 ring-1 ring-amber-200 sm:inline-flex"><Eye className="mr-1 h-3 w-3" /> Read-only demo</span>}
            <div className="hidden text-right sm:block">
              <div className="text-xs font-medium text-slate-700">{user.name}</div>
              <div className="text-[11px] capitalize text-slate-400">{user.sub.split(" · ")[0]}</div>
            </div>
          </div>
          {demo && (
            <div className="border-t border-amber-200 bg-amber-50">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-amber-900 sm:px-6">
                <span>You are exploring the <b>{demo.label}</b> case study. Everything is visible; saving is disabled.</span>
                <span className="flex gap-3">
                  {demo.caseKey && <Link href={`/case-studies/${demo.caseKey}`} className="font-medium underline">Back to case study</Link>}
                  <button onClick={logout} className="font-medium underline">Exit demo</button>
                </span>
              </div>
            </div>
          )}
        </header>
        <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
