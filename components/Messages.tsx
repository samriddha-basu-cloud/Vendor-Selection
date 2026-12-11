"use client";
import { useState } from "react";
import clsx from "clsx";
import { api, useAction, Alert } from "./client";

export default function Messages({
  messages,
  endpoint,
  side,
  vendors,
  disabled,
}: {
  messages: any[];
  endpoint: string;
  side: "org" | "vendor";
  vendors?: { id: number; company_name: string }[];
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [to, setTo] = useState<string>("all");
  const { busy, error, run } = useAction();
  return (
    <div className="space-y-3">
      <div className="max-h-[28rem] space-y-2 overflow-y-auto rounded-lg bg-slate-50 p-3">
        {messages.length === 0 && <div className="py-6 text-center text-sm text-slate-400">No clarifications yet</div>}
        {messages.map((m) => {
          const mine = m.sender_type === side;
          return (
            <div key={m.id} className={clsx("flex", mine ? "justify-end" : "justify-start")}>
              <div className={clsx("max-w-[85%] rounded-2xl px-3 py-2 text-sm shadow-sm", mine ? "bg-brand-600 text-white" : "bg-white text-slate-800")}>
                <div className={clsx("mb-0.5 text-[11px]", mine ? "text-brand-100" : "text-slate-500")}>
                  {m.sender_name}
                  {m.sender_type === "org" && !m.vendor_id ? " · Addendum to all vendors" : ""}
                  {side === "org" && m.sender_type === "org" && m.vendor_id ? ` → ${m.vendor_name}` : ""}
                  {" · "}
                  {new Date(m.created_at).toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                </div>
                <div className="whitespace-pre-wrap">{m.body}</div>
              </div>
            </div>
          );
        })}
      </div>
      {!disabled && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            run(() => api(endpoint, "POST", { body: text, vendor_id: side === "org" && to !== "all" ? Number(to) : undefined })).then(() => setText(""));
          }}
        >
          {side === "org" && vendors && (
            <select className="input" value={to} onChange={(e) => setTo(e.target.value)}>
              <option value="all">Addendum / clarification to all vendors</option>
              {vendors.map((v) => <option key={v.id} value={v.id}>Reply only to {v.company_name}</option>)}
            </select>
          )}
          <textarea className="input" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={side === "vendor" ? "Ask a technical or commercial clarification…" : "Write a clarification or addendum…"} />
          <div className="flex justify-end"><button className="btn-primary" disabled={busy || !text.trim()}>Send</button></div>
          <Alert error={error} />
        </form>
      )}
    </div>
  );
}
