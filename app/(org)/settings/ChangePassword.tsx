"use client";
import { useState } from "react";
import { api, useAction, Alert, Field } from "@/components/client";

export default function ChangePassword({ endpoint }: { endpoint: string }) {
  const [f, setF] = useState({ current: "", next: "" });
  const { busy, error, message, run } = useAction();
  return (
    <div className="space-y-3">
      <Field label="Current password"><input type="password" className="input" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
      <Field label="New password (min 8 characters)"><input type="password" className="input" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
      <Alert error={error} message={message} />
      <button className="btn-primary" disabled={busy || f.next.length < 8} onClick={() => run(() => api(endpoint, "POST", f), { success: "Password changed" }).then(() => setF({ current: "", next: "" }))}>Change password</button>
    </div>
  );
}
