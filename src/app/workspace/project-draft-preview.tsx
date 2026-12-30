"use client";

import { useEffect, useRef, useState } from "react";
import { ProjectSectionContent } from "@/components/projects/project-section-content";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import type { ProjectSection } from "@/lib/project-sections";
import { display, type RecordData } from "./shared";

export function ProjectDraftPreview({ values, overview, sections, onClose }: {
  values: RecordData; overview: RecordData; sections: ProjectSection[]; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  useEffect(() => { dialog.current?.showModal(); }, []);
  const image = display(overview.heroImage);
  return <dialog ref={dialog} className="ws-draft-preview" onCancel={onClose}>
    <header><div><strong>Project draft preview</strong><small>Changes remain unpublished.</small></div>
      <div className="ws-preview-actions"><button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>Desktop</button>
        <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>Mobile</button>
        <button type="button" onClick={onClose}>Close</button></div>
    </header>
    <div className="ws-preview-scroll"><div className={`ws-preview-page ws-preview-page--${device} project-overview-page`}>
      <section className="ws-preview-intro"><h1>{display(values.title) || "Untitled project"}</h1>
        <div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(display(values.description)) }} />
      </section>
      {image && /^(\/(?![\/\\])|https:\/\/)/i.test(image) && <div className="ws-preview-artwork"><img src={image} alt={display(overview.heroImageAlt)} /></div>}
      <ProjectSectionContent sections={sections} details={[["Industry", display(overview.industry)], ["Duration", display(overview.duration)], ["Year", display(overview.year)]]} />
    </div></div>
  </dialog>;
}
