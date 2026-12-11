"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { LogOut, Menu, X } from "lucide-react";

export type NavItem = { href: string; label: string; icon: ReactNode };

export default function Shell({
  nav,
  user,
  children,
  brand,
  logoutUrl,
  afterLogout,
}: {
  nav: NavItem[];
  user: { name: string; sub: string };
  children: ReactNode;
  brand: { title: string; tag: string };
  logoutUrl: string;
  afterLogout: string;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  async function logout() {
    await fetch(logoutUrl, { method: "POST" });
    router.push(afterLogout);
    router.refresh();
  }
  const active = (href: string) => path === href || (href !== "/" && path.startsWith(href + "/")) || path === href;
  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-4 py-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">VS</div>
        <div>
          <div className="text-sm font-semibold text-white">{brand.title}</div>
          <div className="text-[11px] text-brand-200">{brand.tag}</div>
        </div>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-2">
        {nav.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setOpen(false)}
            className={clsx(
              "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm",
              active(n.href) ? "bg-white/15 font-medium text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"
            )}
          >
            <span className="h-4 w-4 shrink-0 [&>svg]:h-4 [&>svg]:w-4">{n.icon}</span>
            {n.label}
          </Link>
        ))}
      </nav>
      <div className="border-t border-white/10 p-3">
        <div className="truncate text-sm font-medium text-white">{user.name}</div>
        <div className="truncate text-xs text-slate-400">{user.sub}</div>
        <button onClick={logout} className="mt-2 flex items-center gap-2 text-xs text-slate-300 hover:text-white">
          <LogOut className="h-3.5 w-3.5" /> Sign out
        </button>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-60 shrink-0 bg-brand-900 lg:fixed lg:inset-y-0 lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/50" />
          <aside className="absolute inset-y-0 left-0 w-64 bg-brand-900" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      )}
      <div className="flex-1 lg:pl-60">
        <header className="app-header sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setOpen(!open)} className="btn-ghost btn-sm" aria-label="Menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="text-sm font-semibold text-ink">{brand.title}</div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
