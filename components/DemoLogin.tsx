"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { api } from "./client";

export default function DemoLogin({ caseKey, persona, next, vendorId, children, className }: { caseKey: string; persona: string; next?: string; vendorId?: number; children: ReactNode; className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        disabled={busy}
        className={clsx(className, busy && "opacity-60")}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            const r = await api<{ redirect: string }>("/api/demo/login", "POST", { case: caseKey, persona, next, vendorId });
            router.push(r.redirect);
          } catch (e: any) {
            setError(e.message);
            setBusy(false);
          }
        }}
      >
        {busy ? "Opening…" : children}
      </button>
      {error && <span className="block text-xs text-rose-600">{error}</span>}
    </>
  );
}
