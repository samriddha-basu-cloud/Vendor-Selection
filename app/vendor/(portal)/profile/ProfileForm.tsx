"use client";
import { useState } from "react";
import { api, useAction, Alert, Field } from "@/components/client";

export default function ProfileForm({ vendor, categories, certifications }: { vendor: any; categories: any[]; certifications: string[] }) {
  const [f, setF] = useState<any>({ ...vendor, categories: (vendor.categories || []).map(Number), certifications: vendor.certifications || [] });
  const { busy, error, message, run } = useAction();
  const toggle = (k: string, v: any) => setF({ ...f, [k]: f[k].includes(v) ? f[k].filter((x: any) => x !== v) : [...f[k], v] });
  const text = (k: string, l: string, type = "text") => <Field key={k} label={l}><input className="input" type={type} value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>;
  return (
    <div className="space-y-4">
      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        {text("company_name", "Company name")}
        {text("contact_person", "Contact person")}
        {text("phone", "Phone")}
        {text("website", "Website")}
        {text("tax_id", "GSTIN / Tax ID")}
        {text("year_established", "Year established", "number")}
        {text("address", "Address")}
        {text("city", "City")}
        {text("country", "Country")}
        {text("annual_turnover", "Annual turnover", "number")}
        {text("employees", "Employees", "number")}
        {text("manufacturing_capacity", "Manufacturing capacity (e.g. 5000 t/yr, 40 m bay, 300 t crane)")}
      </div>
      <div className="card p-4">
        <div className="label">Equipment categories you supply (you see open RFQs for these)</div>
        <div className="flex flex-wrap gap-1.5">{categories.map((c) => <button type="button" key={c.id} onClick={() => toggle("categories", c.id)} className={`chip border ${f.categories.includes(c.id) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 text-slate-600"}`}>{c.name}</button>)}</div>
        <div className="label mt-4">Certifications & approvals held</div>
        <div className="flex flex-wrap gap-1.5">{certifications.map((c) => <button type="button" key={c} onClick={() => toggle("certifications", c)} className={`chip border ${f.certifications.includes(c) ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-200 text-slate-600"}`}>{c}</button>)}</div>
        <Field label="Experience, key references & installations" className="mt-4">
          <textarea className="input" rows={5} value={f.experience ?? ""} onChange={(e) => setF({ ...f, experience: e.target.value })} placeholder="e.g. 120+ TEMA R exchangers supplied to IOCL, BPCL, Reliance since 2010; largest shell 2.4 m ID…" />
        </Field>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={busy} onClick={() => run(() => api("/api/vendor/profile", "PUT", f), { success: "Profile saved" })}>Save profile</button>
        <Alert error={error} message={message} />
      </div>
    </div>
  );
}
