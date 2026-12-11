"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, Alert, Field } from "./client";

export default function VendorLoginForm() {
  const router = useRouter();
  const [f, setF] = useState({ email: "", password: "", org: "" });
  const [choices, setChoices] = useState<{ slug: string; name: string }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<any>("/api/vendor-auth/login", "POST", f);
      if (r.chooseOrg) {
        setChoices(r.chooseOrg);
        setF((x) => ({ ...x, org: r.chooseOrg[0].slug }));
        setBusy(false);
        return;
      }
      router.push("/vendor/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Email"><input className="input" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      <Field label="Password"><input className="input" type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
      {choices && (
        <Field label="You are registered with several buyers – choose one">
          <select className="input" value={f.org} onChange={(e) => setF({ ...f, org: e.target.value })}>
            {choices.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        </Field>
      )}
      <Alert error={error} />
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
