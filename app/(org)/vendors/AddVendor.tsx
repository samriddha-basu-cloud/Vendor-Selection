"use client";
import { useState } from "react";
import { api, useAction, Alert, Field, Modal } from "@/components/client";

export default function AddVendor({ categories, certifications }: { categories: any[]; certifications: string[] }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState<any>({ categories: [], certifications: [] });
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const { busy, error, run } = useAction();
  const toggle = (k: string, v: any) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x: any) => x !== v) : [...f[k], v] });
  return (
    <>
      <button className="btn-primary" onClick={() => { setOpen(true); setCreated(null); }}>+ Add vendor</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add vendor (pre-approved)" wide>
        {created ? (
          <div className="space-y-3 text-sm">
            <p>Vendor created and approved. Share these portal credentials with the vendor (shown once):</p>
            <div className="rounded-lg bg-slate-50 p-3 font-mono text-xs">Portal: {typeof window !== "undefined" ? window.location.origin : ""}/vendor<br />Email: {created.email}<br />Temporary password: {created.password}</div>
            <button className="btn-secondary" onClick={() => setOpen(false)}>Done</button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              {[["company_name", "Company name *"], ["email", "Email *"], ["contact_person", "Contact person"], ["phone", "Phone"], ["city", "City"], ["country", "Country"], ["tax_id", "GSTIN / Tax ID"], ["year_established", "Year established"]].map(([k, l]) => (
                <Field key={k} label={l}><input className="input" value={f[k] || ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
              ))}
            </div>
            <div>
              <div className="label">Supplies equipment categories</div>
              <div className="flex flex-wrap gap-1.5">{categories.map((c) => <button type="button" key={c.id} onClick={() => toggle("categories", c.id)} className={`chip border ${f.categories.includes(c.id) ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-slate-600"}`}>{c.name}</button>)}</div>
            </div>
            <div>
              <div className="label">Certifications</div>
              <div className="flex flex-wrap gap-1.5">{certifications.map((c) => <button type="button" key={c} onClick={() => toggle("certifications", c)} className={`chip border ${f.certifications.includes(c) ? "border-brand-600 bg-brand-600 text-white" : "border-slate-200 text-slate-600"}`}>{c}</button>)}</div>
            </div>
            <Alert error={error} />
            <button className="btn-primary" disabled={busy} onClick={() => run(() => api("/api/vendors", "POST", f), { refresh: true }).then((r: any) => r && setCreated(r))}>Create vendor</button>
          </div>
        )}
      </Modal>
    </>
  );
}
