"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import clsx from "clsx";

export async function api<T = any>(url: string, method = "POST", data?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: data !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: data !== undefined ? JSON.stringify(data) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
  return json as T;
}

/** Wraps an async action with busy/error state and router refresh */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  async function run<T>(fn: () => Promise<T>, opts: { success?: string; refresh?: boolean; redirect?: string | ((r: T) => string) } = {}) {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const r = await fn();
      if (opts.success) setMessage(opts.success);
      if (opts.redirect) router.push(typeof opts.redirect === "function" ? opts.redirect(r) : opts.redirect);
      else if (opts.refresh !== false) router.refresh();
      return r;
    } catch (e: any) {
      setError(e.message || "Something went wrong");
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, message, run, setError, setMessage };
}

export function Alert({ error, message }: { error?: string | null; message?: string | null }) {
  if (!error && !message) return null;
  return (
    <div className={clsx("rounded-lg px-3 py-2 text-sm", error ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200" : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200")}>
      {error || message}
    </div>
  );
}

export function Field({ label, children, hint, className }: { label: ReactNode; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <label className={clsx("block", className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className={clsx("max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-4 py-3">
          <h3 className="text-sm font-semibold text-ink">{title}</h3>
          <button className="btn-ghost btn-sm" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmButton({ onConfirm, children, className = "btn-secondary btn-sm", confirm = "Are you sure?", disabled }: { onConfirm: () => void; children: ReactNode; className?: string; confirm?: string; disabled?: boolean }) {
  const [ask, setAsk] = useState(false);
  if (ask)
    return (
      <span className="inline-flex items-center gap-1">
        <span className="text-xs text-slate-600">{confirm}</span>
        <button type="button" className="btn-danger btn-sm" onClick={() => { setAsk(false); onConfirm(); }}>Yes</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setAsk(false)}>No</button>
      </span>
    );
  return (
    <button type="button" className={className} onClick={() => setAsk(true)} disabled={disabled}>
      {children}
    </button>
  );
}
