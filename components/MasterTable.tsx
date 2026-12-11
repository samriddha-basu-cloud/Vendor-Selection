"use client";
import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { api, useAction, Alert } from "./client";

export type Col = {
  key: string;
  label: string;
  type?: "text" | "number" | "select" | "checkbox" | "textarea" | "list";
  options?: { value: string | number | null; label: string }[];
  width?: string;
  placeholder?: string;
};

export default function MasterTable({ table, rows, cols, defaults = {}, readOnly, addLabel = "Add row" }: { table: string; rows: any[]; cols: Col[]; defaults?: Record<string, any>; readOnly?: boolean; addLabel?: string }) {
  const [data, setData] = useState<any[]>(rows);
  const [dirty, setDirty] = useState<Record<string, boolean>>({});
  const { busy, error, message, run } = useAction();
  useEffect(() => setData(rows), [rows]);

  const update = (idx: number, key: string, value: any) => {
    setData((d) => d.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
    setDirty((x) => ({ ...x, [data[idx].id ?? `new${idx}`]: true }));
  };
  const payload = (r: any) => {
    const p: Record<string, any> = { ...defaults };
    cols.forEach((c) => {
      let v = r[c.key];
      if (c.type === "number") v = v === "" || v === null || v === undefined ? null : Number(v);
      if (c.type === "list") v = Array.isArray(v) ? v : String(v || "").split(",").map((x) => x.trim()).filter(Boolean);
      if (c.type === "select" && v === "") v = null;
      p[c.key] = v;
    });
    return p;
  };
  const save = (r: any, idx: number) =>
    run(async () => {
      const res = r.id ? await api(`/api/master/${table}/${r.id}`, "PUT", payload(r)) : await api(`/api/master/${table}`, "POST", payload(r));
      setData((d) => d.map((x, i) => (i === idx ? res : x)));
      setDirty((x) => ({ ...x, [r.id ?? `new${idx}`]: false }));
    }, { success: "Saved" });
  const remove = (r: any, idx: number) =>
    run(async () => {
      if (r.id) await api(`/api/master/${table}/${r.id}`, "DELETE");
      setData((d) => d.filter((_, i) => i !== idx));
    }, { success: "Deleted" });
  const add = () => {
    const blank: any = {};
    cols.forEach((c) => (blank[c.key] = c.type === "checkbox" ? false : c.type === "list" ? [] : ""));
    setData((d) => [...d, { ...blank, ...Object.fromEntries(Object.entries(defaults).filter(([k]) => cols.some((c) => c.key === k))) }]);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="tbl">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} style={{ minWidth: c.width }}>{c.label}</th>
              ))}
              {!readOnly && <th className="w-24" />}
            </tr>
          </thead>
          <tbody>
            {data.map((r, idx) => (
              <tr key={r.id ?? `n${idx}`}>
                {cols.map((c) => (
                  <td key={c.key} style={{ minWidth: c.width }}>
                    {readOnly ? (
                      <span>{c.type === "checkbox" ? (r[c.key] ? "Yes" : "No") : c.type === "list" ? (r[c.key] || []).join(", ") : c.options ? c.options.find((o) => String(o.value) === String(r[c.key]))?.label ?? r[c.key] : String(r[c.key] ?? "")}</span>
                    ) : c.type === "checkbox" ? (
                      <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={!!r[c.key]} onChange={(e) => update(idx, c.key, e.target.checked)} />
                    ) : c.type === "select" ? (
                      <select className="input-sm" value={r[c.key] ?? ""} onChange={(e) => update(idx, c.key, e.target.value)}>
                        {c.options!.map((o) => (
                          <option key={String(o.value)} value={o.value ?? ""}>{o.label}</option>
                        ))}
                      </select>
                    ) : c.type === "textarea" ? (
                      <textarea className="input-sm" rows={2} value={r[c.key] ?? ""} onChange={(e) => update(idx, c.key, e.target.value)} />
                    ) : c.type === "list" ? (
                      <input className="input-sm" placeholder={c.placeholder || "comma separated"} value={Array.isArray(r[c.key]) ? r[c.key].join(", ") : r[c.key] ?? ""} onChange={(e) => update(idx, c.key, e.target.value)} />
                    ) : (
                      <input className="input-sm" type={c.type === "number" ? "number" : "text"} step="any" placeholder={c.placeholder} value={r[c.key] ?? ""} onChange={(e) => update(idx, c.key, e.target.value)} />
                    )}
                  </td>
                ))}
                {!readOnly && (
                  <td>
                    <div className="flex gap-1">
                      <button type="button" title="Save" className={dirty[r.id ?? `new${idx}`] || !r.id ? "btn-primary btn-sm" : "btn-secondary btn-sm"} disabled={busy} onClick={() => save(r, idx)}>
                        <Save className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" title="Delete" className="btn-ghost btn-sm text-rose-600" disabled={busy} onClick={() => remove(r, idx)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={cols.length + 1} className="py-6 text-center text-slate-400">No rows yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className="btn-secondary btn-sm" onClick={add}><Plus className="h-3.5 w-3.5" /> {addLabel}</button>
          <span className="text-xs text-slate-500">Edit cells, then press the save icon on each changed row.</span>
        </div>
      )}
      <Alert error={error} message={message} />
    </div>
  );
}
