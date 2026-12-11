"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, Alert, Field } from "./client";

export default function AuthForm({ endpoint, redirectTo, fields, submitLabel }: { endpoint: string; redirectTo: string; fields: { name: string; label: string; type?: string; required?: boolean; placeholder?: string }[]; submitLabel: string }) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(endpoint, "POST", values);
      router.push(redirectTo);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      {fields.map((f) => (
        <Field key={f.name} label={f.label}>
          <input
            className="input"
            type={f.type || "text"}
            required={f.required !== false}
            placeholder={f.placeholder}
            value={values[f.name] || ""}
            onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
          />
        </Field>
      ))}
      <Alert error={error} />
      <button className="btn-primary w-full" disabled={busy}>
        {busy ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}
