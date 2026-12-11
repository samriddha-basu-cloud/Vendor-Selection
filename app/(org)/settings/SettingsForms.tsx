"use client";
import { useState } from "react";
import { api, useAction, Alert, Field } from "@/components/client";
import WeightEditor from "@/components/WeightEditor";

export function OrgForm({ initial, disabled }: { initial: any; disabled: boolean }) {
  const [f, setF] = useState<any>({ name: "", currency: "INR", rfqPrefix: "RFQ", poPrefix: "PO", ...initial });
  const { busy, error, message, run } = useAction();
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Organization name"><input className="input" disabled={disabled} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Default currency"><select className="input" disabled={disabled} value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{["INR", "USD", "EUR", "GBP", "AED", "SAR", "SGD"].map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="RFQ number prefix"><input className="input" disabled={disabled} value={f.rfqPrefix} onChange={(e) => setF({ ...f, rfqPrefix: e.target.value })} /></Field>
        <Field label="PO number prefix"><input className="input" disabled={disabled} value={f.poPrefix} onChange={(e) => setF({ ...f, poPrefix: e.target.value })} /></Field>
        <Field label="Industry"><input className="input" disabled={disabled} value={f.industry || ""} onChange={(e) => setF({ ...f, industry: e.target.value })} placeholder="e.g. Refinery & petrochemicals" /></Field>
        <Field label="Location"><input className="input" disabled={disabled} value={f.location || ""} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      </div>
      <Alert error={error} message={message} />
      {!disabled && <button className="btn-primary" disabled={busy} onClick={() => run(() => api("/api/settings", "PUT", { key: "organization", value: f }), { success: "Saved" })}>Save</button>}
    </div>
  );
}

export function DefaultsForm({ initial, disabled }: { initial: any; disabled: boolean }) {
  const [main, setMain] = useState([initial.main.technical, initial.main.cost, initial.main.terms]);
  const [sub, setSub] = useState([initial.techSub.specs, initial.techSub.qualification, initial.techSub.performance]);
  const { busy, error, message, run } = useAction();
  return (
    <div className="space-y-4">
      <WeightEditor compact title="Default pillar weights for new RFQs" items={["Technical", "P2P cost", "Terms & conditions"]} weights={main} onChange={setMain} />
      <WeightEditor compact title="Default technical sub-weights" items={["Spec compliance", "Certifications", "Past quality"]} weights={sub} onChange={setSub} />
      <Alert error={error} message={message} />
      {!disabled && <button className="btn-primary" disabled={busy} onClick={() => run(() => api("/api/settings", "PUT", { key: "evaluation_defaults", value: { main: { technical: main[0], cost: main[1], terms: main[2] }, techSub: { specs: sub[0], qualification: sub[1], performance: sub[2] } } }), { success: "Saved" })}>Save defaults</button>}
    </div>
  );
}

export function UsersTable({ users, me }: { users: any[]; me: number }) {
  const [f, setF] = useState<any>({ role: "buyer" });
  const [pw, setPw] = useState<string | null>(null);
  const { busy, error, message, run } = useAction();
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="tbl">
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Active</th><th /></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td className="text-xs">{u.email}</td>
                <td>
                  <select className="input-sm w-32" defaultValue={u.role} disabled={u.id === me} onChange={(e) => run(() => api(`/api/users/${u.id}`, "PATCH", { role: e.target.value }), { success: "Role updated" })}>
                    {["admin", "buyer", "evaluator", "viewer"].map((r) => <option key={r}>{r}</option>)}
                  </select>
                </td>
                <td><input type="checkbox" className="accent-brand-600" defaultChecked={u.active} disabled={u.id === me} onChange={(e) => run(() => api(`/api/users/${u.id}`, "PATCH", { active: e.target.checked }), { success: "Updated" })} /></td>
                <td><button className="btn-ghost btn-sm" onClick={() => run(() => api(`/api/users/${u.id}`, "PATCH", { reset_password: true })).then((r: any) => r?.password && setPw(`${u.email}: ${r.password}`))}>Reset password</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pw && <div className="rounded-lg bg-amber-50 p-3 font-mono text-xs text-amber-900">New temporary password (shown once) – {pw}</div>}
      <div className="rounded-lg border border-slate-200 p-3">
        <div className="mb-2 text-sm font-medium">Add team member</div>
        <div className="grid gap-2 sm:grid-cols-4">
          <input className="input" placeholder="Name" value={f.name || ""} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <input className="input" placeholder="Email" value={f.email || ""} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="buyer">Buyer (create RFQs, award)</option>
            <option value="evaluator">Evaluator (score, clarify)</option>
            <option value="viewer">Viewer (read-only)</option>
            <option value="admin">Admin (everything + users)</option>
          </select>
          <button className="btn-primary" disabled={busy || !f.name || !f.email} onClick={() => run(() => api("/api/users", "POST", f)).then((r: any) => { if (r?.password) { setPw(`${f.email}: ${r.password}`); setF({ role: "buyer" }); } })}>Add user</button>
        </div>
      </div>
      <Alert error={error} message={message} />
    </div>
  );
}
