"use client";
import { useState } from "react";
import { X } from "lucide-react";
import { api, useAction, Alert } from "./client";

export default function ListSetting({ settingKey, initial, placeholder, readOnly }: { settingKey: string; initial: string[]; placeholder?: string; readOnly?: boolean }) {
  const [items, setItems] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  const { busy, error, message, run } = useAction();
  const save = (next: string[]) => run(async () => { await api("/api/settings", "PUT", { key: settingKey, value: next }); setItems(next); }, { success: "Saved" });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {items.map((c) => (
          <span key={c} className="chip gap-1 bg-slate-100 text-slate-700">
            {c}
            {!readOnly && <button className="text-slate-400 hover:text-rose-600" onClick={() => save(items.filter((x) => x !== c))} disabled={busy}><X className="h-3 w-3" /></button>}
          </span>
        ))}
      </div>
      {!readOnly && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim() && !items.includes(draft.trim())) { save([...items, draft.trim()]); setDraft(""); } }}>
          <input className="input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={placeholder} />
          <button className="btn-secondary" disabled={busy}>Add</button>
        </form>
      )}
      <Alert error={error} message={message} />
    </div>
  );
}
