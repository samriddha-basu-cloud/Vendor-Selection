"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, Alert, Field } from "@/components/client";

export default function RegisterForm({ categories, certifications, org }: { categories: any[]; certifications: string[]; org: string }) {
  const router = useRouter();
  const [f, setF] = useState<any>({ categories: [], certifications: [] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toggle = (k: string, v: any) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x: any) => x !== v) : [...f[k], v] });
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setError(null);
      try { await api("/api/vendor-auth/register", "POST", { ...f, org }); router.push("/vendor/profile"); router.refresh(); } catch (err: any) { setError(err.message); setBusy(false); }
    }}>
      <Field label="Company name *"><input className="input" required value={f.company_name || ""} onChange={(e) => setF({ ...f, company_name: e.target.value })} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Contact person"><input className="input" value={f.contact_person || ""} onChange={(e) => setF({ ...f, contact_person: e.target.value })} /></Field>
        <Field label="Phone"><input className="input" value={f.phone || ""} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="City"><input className="input" value={f.city || ""} onChange={(e) => setF({ ...f, city: e.target.value })} /></Field>
        <Field label="Country"><input className="input" value={f.country || ""} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field>
      </div>
      <div>
        <div className="label">Equipment you supply</div>
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">{categories.map((c) => <button type="button" key={c.id} onClick={() => toggle("categories", c.id)} className={`chip border ${f.categories.includes(c.id) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 text-slate-600"}`}>{c.name}</button>)}</div>
      </div>
      <div>
        <div className="label">Certifications held</div>
        <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">{certifications.map((c) => <button type="button" key={c} onClick={() => toggle("certifications", c)} className={`chip border ${f.certifications.includes(c) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 text-slate-600"}`}>{c}</button>)}</div>
      </div>
      <Field label="Email (login) *"><input className="input" type="email" required value={f.email || ""} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Password (min 8 characters) *"><input className="input" type="password" required minLength={8} value={f.password || ""} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      <Alert error={error} />
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Registering…" : "Register"}</button>
    </form>
  );
}
