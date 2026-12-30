"use client";

import { useState } from "react";
import { CheckCircle2, ImagePlus, AlertTriangle, Trash2 } from "lucide-react";
import { WorkspaceButton, WorkspaceInput } from "./workspace-ui";
import type { ProjectImageSpec } from "@/lib/project-sections";

type Dimensions = { width: number; height: number };

async function readDimensions(file: File): Promise<Dimensions> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error("This image could not be read."));
      image.src = url;
    });
  } finally { URL.revokeObjectURL(url); }
}

export function ProjectImageUpload({ label, src, spec, onChange, onUpload, hideSize = false }: {
  label: string;
  src: string;
  spec: ProjectImageSpec;
  onChange: (src: string) => void;
  onUpload: (file: File) => Promise<string>;
  hideSize?: boolean;
}) {
  const [dimensions, setDimensions] = useState<(Dimensions & { src: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failedSrc, setFailedSrc] = useState("");
  const actual = dimensions?.src === src ? dimensions : null;
  const mismatch = actual && Math.abs((actual.width / actual.height) / (spec.width / spec.height) - 1) > 0.05;
  const isVector = /\.svg(?:[?#]|$)/i.test(src);
  const tooSmall = actual && !isVector && (actual.width < spec.width / 2 || actual.height < spec.height / 2);

  async function select(file?: File) {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setError("Choose a JPEG, PNG or WebP image up to 3 MB.");
      return;
    }
    setBusy(true);
    try {
      const size = await readDimensions(file);
      const url = await onUpload(file);
      if (!url) throw new Error("The upload did not return an image URL.");
      setDimensions({ ...size, src: url });
      onChange(url);
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setBusy(false); }
  }

  return <div className="ws-project-upload">
    <div className="ws-project-upload-guide"><strong>{label}</strong>
      {!hideSize && <span>Recommended · {spec.width.toLocaleString("en-US")} × {spec.height.toLocaleString("en-US")} px</span>}
    </div>
    {src && /^(\/(?![\/\\])|https:\/\/)/i.test(src) && <div className="ws-project-preview-frame" style={{ aspectRatio: `${spec.width} / ${spec.height}` }}>
      <img key={src} src={src} alt={`${label} frame preview`}
        onLoad={e => { const { naturalWidth: width, naturalHeight: height } = e.currentTarget; setFailedSrc(""); if (width && height) setDimensions({ src, width, height }); }}
        onError={() => { setFailedSrc(src); setDimensions(null); }} />
    </div>}
    {failedSrc && failedSrc === src && <p className="tw-error" role="alert">Image preview could not be loaded.</p>}
    {actual && <p className={`ws-image-status ${mismatch ? "ws-image-status-warning" : tooSmall ? "ws-image-status-low" : "ws-image-status-ready"}`} role="status">
      {mismatch || tooSmall ? <AlertTriangle size={16} aria-hidden="true" /> : <CheckCircle2 size={16} aria-hidden="true" />}
      {mismatch ? "May crop in this frame" : tooSmall ? "Low resolution" : "Ready"}
      <small>{isVector ? "SVG" : `${actual.width.toLocaleString("en-US")} × ${actual.height.toLocaleString("en-US")} px`}</small>
    </p>}
    <div className="ws-upload-controls">
      <label className="ws-upload-button"><ImagePlus size={16} aria-hidden="true" />{busy ? "Uploading…" : src ? "Replace image" : "Upload image"}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only"
          onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void select(file); }} />
      </label>
      {src && <WorkspaceButton type="button" className="tw-secondary" disabled={busy} onClick={() => { setDimensions(null); setFailedSrc(""); onChange(""); }}><Trash2 size={14} aria-hidden="true" /> Remove</WorkspaceButton>}
    </div>
    <small>JPEG, PNG or WebP · max 3 MB</small>
    <details className="ws-image-advanced"><summary>Advanced · Image URL</summary>
      <label className="workspace-label">Image URL
        <WorkspaceInput value={src} onChange={e => { setDimensions(null); setFailedSrc(""); onChange(e.target.value); }} />
      </label>
    </details>
    {error && <p className="tw-error" role="alert">{error}</p>}
  </div>;
}
