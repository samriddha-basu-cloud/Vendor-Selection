"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, Alert, Field } from "@/components/client";

export default function SignupForm({ needsCode }: { needsCode: boolean }) {
  const router = useRouter();
  const [f, setF] = useState<any>({ currency: "INR" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api("/api/orgs/signup", "POST", f);
          router.push("/dashboard");
          router.refresh();
        } catch (err: any) {
          setError(err.message);
          setBusy(false);
        }
      }}
    >
      <Field label="Organization name *"><input className="input" required value={f.orgName || ""} onChange={set("orgName")} placeholder="e.g. ABC Petrochemicals Ltd." /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Industry"><input className="input" value={f.industry || ""} onChange={set("industry")} placeholder="Refinery, petrochemicals…" /></Field>
        <Field label="Default currency">
          <select className="input" value={f.currency} onChange={set("currency")}>{["INR", "USD", "EUR", "GBP", "AED", "SAR", "SGD"].map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
      </div>
      <Field label="Location"><input className="input" value={f.location || ""} onChange={set("location")} placeholder="City, country" /></Field>
      <div className="border-t border-slate-100 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Administrator</div>
      <Field label="Your name *"><input className="input" required value={f.name || ""} onChange={set("name")} /></Field>
      <Field label="Work email *"><input className="input" type="email" required value={f.email || ""} onChange={set("email")} /></Field>
      <Field label="Password (min 8 characters) *"><input className="input" type="password" required minLength={8} value={f.password || ""} onChange={set("password")} /></Field>
      {needsCode && <Field label="Sign-up code *" hint="Provided by the platform owner."><input className="input" required value={f.signupCode || ""} onChange={set("signupCode")} /></Field>}
      <Alert error={error} />
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating your workspace…" : "Create organization"}</button>
      <p className="text-center text-xs text-slate-500">The standard petrochemical equipment catalog, cost heads and T&C library are copied into your workspace – edit them freely.</p>
    </form>
  );
}
