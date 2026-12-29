"use client";

import type { RecordData } from "./shared";

function flatten(value: unknown, path = "", out: Record<string, unknown> = {}) {
  if (Array.isArray(value)) value.forEach((item, i) => flatten(item, path + "[" + i + "]", out));
  else if (value && typeof value === "object") Object.entries(value).forEach(([key, item]) => flatten(item, path ? path + "." + key : key, out));
  else out[path] = value;
  return out;
}

function label(path: string) {
  return path.replace(/\[(\d+)\]/g, (_, n: string) => " " + (Number(n) + 1))
    .replace(/\./g, " · ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

function isImage(value: unknown, key: string): value is string {
  return typeof value === "string" && /image|cover|src/i.test(key) && /^(\/|https?:\/\/)/i.test(value) && !/alt|title/i.test(key);
}

function Value({ value, field }: { value: unknown; field: string }) {
  if (isImage(value, field)) return <div className="ws-diff-image"><img src={value} alt="Image preview" /><small>{value}</small></div>;
  const text = value == null || value === "" ? "—" : String(value).replace(/<[^>]*>/g, " ");
  return <pre>{text}</pre>;
}

export function ReviewChanges({ before, proposed }: { before: RecordData; proposed: RecordData }) {
  const old = flatten(before), next = flatten(proposed);
  const fields = [...new Set([...Object.keys(old), ...Object.keys(next)])]
    .filter(key => !/(^|\.)(id|createdAt|updatedAt)$/.test(key) && JSON.stringify(old[key]) !== JSON.stringify(next[key]));
  return <details className="ws-review-changes">
    <summary>Compare changes ({fields.length})</summary>
    {!fields.length && <p>No visible content differences.</p>}
    {fields.map(key => <div className="tw-diff" key={key}><strong>{label(key)}</strong>
      <div className="tw-compare"><div><small>Published before</small><Value value={old[key]} field={key} /></div>
        <div><small>Proposed</small><Value value={next[key]} field={key} /></div></div>
    </div>)}
  </details>;
}
