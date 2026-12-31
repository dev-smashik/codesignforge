"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ProjectOverviewHero, ProjectOverviewArtwork } from "@/components/projects/project-overview-hero";
import { ProjectSectionContent } from "@/components/projects/project-section-content";
import { ProjectStudioContent } from "@/components/projects/project-studio-content";
import { googleFontsStylesheet, resolveProjectOverview, type ProjectOverviewData } from "@/lib/project-overview";
import type { ProjectSection } from "@/lib/project-sections";
import { display, type RecordData } from "./shared";

const previewDocument = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"></head><body></body></html>";

export function ProjectDraftPreview({ values, overview, sections, onClose }: {
  values: RecordData; overview: RecordData; sections: ProjectSection[]; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const prepared = useRef(new WeakSet<Document>());
  const [device, setDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [frameDocument, setFrameDocument] = useState<Document | null>(null);
  const project = {
    title: display(values.title) || "Untitled project",
    description: display(values.description),
    category: display(values.category),
    tags: Array.isArray(values.tags) ? values.tags.map(String) : [],
    overview: overview as Partial<ProjectOverviewData>,
  };
  const resolved = resolveProjectOverview(project.overview);

  const fontStylesheet = googleFontsStylesheet(resolved.headingFont, resolved.bodyFont);
  const prepareFrame = useCallback((element: HTMLIFrameElement) => {
    const doc = element.contentDocument;
    if (!doc || doc.URL !== "about:srcdoc" || prepared.current.has(doc)) return;
    prepared.current.add(doc);
    doc.documentElement.className = document.documentElement.className;
    doc.documentElement.style.cssText = document.documentElement.style.cssText;
    doc.body.className = document.body.className;
    for (const stylesheet of document.querySelectorAll('link[rel="stylesheet"], style')) {
      const copy = stylesheet.cloneNode(true) as HTMLElement;
      if (stylesheet instanceof HTMLLinkElement && copy instanceof HTMLLinkElement) copy.href = stylesheet.href;
      if (stylesheet instanceof HTMLElement && stylesheet.nonce) copy.nonce = stylesheet.nonce;
      doc.head.appendChild(copy);
    }
    const fonts = doc.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href = fontStylesheet;
    doc.head.appendChild(fonts);
    setFrameDocument(doc);
  }, [fontStylesheet]);
  useEffect(() => {
    dialog.current?.showModal();
    if (frame.current) prepareFrame(frame.current);
  }, [prepareFrame]);

  return <dialog ref={dialog} className="ws-draft-preview workspace-theme" onCancel={onClose} aria-label="Project draft preview">
    <header><div><strong>Project draft preview</strong><small>Changes remain unpublished.</small></div>
      <div className="ws-preview-actions"><button type="button" aria-pressed={device === "desktop"} onClick={() => setDevice("desktop")}>Desktop</button>
        <button type="button" aria-pressed={device === "tablet"} onClick={() => setDevice("tablet")}>Tablet</button>
        <button type="button" aria-pressed={device === "mobile"} onClick={() => setDevice("mobile")}>Mobile</button>
        <button type="button" onClick={onClose}>Close</button></div>
    </header>
    <div className="ws-preview-scroll">
      <iframe ref={frame} title={`Project ${device} preview`} className={`ws-preview-frame ws-preview-frame--${device}`} srcDoc={previewDocument} onLoad={event => prepareFrame(event.currentTarget)} />
      {frameDocument && createPortal(
        <main className="project-overview-page" style={{ "--project-heading-font": `"${resolved.headingFont}"`, "--project-body-font": `"${resolved.bodyFont}"` } as CSSProperties}
          onClick={event => {
            const link = (event.target as Element).closest("a");
            if (!link) return;
            event.preventDefault();
            const href = link.getAttribute("href");
            if (href?.startsWith("#")) frameDocument.getElementById(href.slice(1))?.scrollIntoView();
          }}>
          <ProjectOverviewHero project={project} />
          <ProjectOverviewArtwork project={project} />
          {Array.isArray(resolved.studioBlocks)
            ? <ProjectStudioContent blocks={resolved.studioBlocks} spacing={resolved.studioSpacing} sections={sections} details={[["Industry", resolved.industry], ["Services", project.tags.join(" · ") || project.category], ["Duration", resolved.duration], ["Year", resolved.year || ""]]} />
            : <ProjectSectionContent sections={sections} details={[["Industry", resolved.industry], ["Services", project.tags.join(" · ") || project.category], ["Duration", resolved.duration], ["Year", resolved.year || ""]]} />}
        </main>, frameDocument.body
      )}
    </div>
  </dialog>;
}
