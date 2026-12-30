"use client";

import { useState } from "react";
import { ImagePlus } from "lucide-react";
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

export function ProjectImageUpload({ label, src, spec, onChange, onUpload }: {
  label: string;
  src: string;
  spec: ProjectImageSpec;
  onChange: (src: string) => void;
  onUpload: (file: File) => Promise<string>;
}) {
  const [dimensions, setDimensions] = useState<(Dimensions & { src: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const actual = dimensions?.src === src ? dimensions : null;
  const mismatch = actual && Math.abs((actual.width / actual.height) / (spec.width / spec.height) - 1) > 0.05;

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
      <span>Recommended upload · {spec.width.toLocaleString("en-US")} × {spec.height.toLocaleString("en-US")} px</span>
      <small>Figma frame · {spec.width / 2} × {spec.height / 2} px. Mobile · {spec.mobile}.</small>
    </div>
    <label className="workspace-label">Image URL
      <WorkspaceInput value={src} onChange={e => { setDimensions(null); onChange(e.target.value); }} />
    </label>
    <div className="ws-upload-controls">
      <label className="ws-upload-button"><ImagePlus size={16} aria-hidden="true" />{busy ? "Uploading…" : "Choose image"}
        <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="sr-only"
          onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void select(file); }} />
      </label>
      {src && <WorkspaceButton type="button" className="tw-secondary" disabled={busy} onClick={() => { setDimensions(null); onChange(""); }}>Clear image</WorkspaceButton>}
      <small>JPEG, PNG or WebP · max 3 MB</small>
    </div>
    {src && /^(\/(?![\/\\])|https:\/\/)/i.test(src) && <img key={src} className="ws-project-upload-preview" src={src} alt={label + " preview"}
      onLoad={e => { const { naturalWidth: width, naturalHeight: height } = e.currentTarget; if (width && height) setDimensions({ src, width, height }); }}
      onError={() => setError("Image preview could not be loaded.")} />}
    {actual && <small>Actual image {actual.width.toLocaleString("en-US")} × {actual.height.toLocaleString("en-US")} px</small>}
    {mismatch && <p className="ws-image-warning" role="status">This image has a different aspect ratio. The page may crop its edges.</p>}
    {error && <p className="tw-error" role="alert">{error}</p>}
  </div>;
}
