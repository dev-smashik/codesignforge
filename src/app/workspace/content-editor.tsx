"use client";
import { WorkspaceButton, WorkspaceInput, WorkspaceTextarea, WorkspaceLabel } from "./workspace-ui";
import { Card as WorkspaceCard } from "@/components/ui/card";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ProjectSectionsEditor } from "@/components/admin/project-sections-editor";
import { createBlankProjectOverview, projectCoverSpec, projectHeroSpec, projectSectionSpecs, resolveProjectSections, type ProjectSection } from "@/lib/project-sections";
import { ProjectDraftPreview } from "./project-draft-preview";
import { ProjectImageUpload } from "./project-image-upload";
import { ProjectImageChecklist } from "./project-image-checklist";
import { ProjectStudioEditor } from "./project-studio-editor";
import type { StudioBlock } from "@/lib/project-studio";
import { api, display, upload, type RecordData, type Resource, type Revision } from "./shared";

const empty: Record<Resource, RecordData> = {
  projects: { title: "", description: "", category: "", tags: [], image: "", imageAlt: "", slug: "", overview: createBlankProjectOverview() },
  blogs: { title: "", slug: "", description: "", tags: "", cover: "", author: "", authorImage: "", bodyHtml: "<p></p>", seoTitle: "", metaDescription: "" },
  services: { title: "", description: "", bullets: [], imageSrc: "", imageAlt: "" },
};
const projectSteps = [
  { id: "basic", label: "Basic information" }, { id: "content", label: "Description" },
  { id: "media", label: "Project card cover" }, { id: "details", label: "Project details & artwork" },
  ...projectSectionSpecs.map(section => ({ id: `section:${section.id}`, label: section.label })),
];
export function ContentEditor({ resource, record, revision, canSubmit, onClose, onSaved, notify, onDirtyChange }: {
  resource: Resource; record?: RecordData; revision?: Revision; canSubmit: boolean; onClose: (saved?: boolean) => void; onSaved: () => Promise<void>; notify: (s: string) => void; onDirtyChange: (dirty: boolean) => void;
}) {
  const [values, setValues] = useState<RecordData>(() => {
    const initial = { ...empty[resource], ...(revision?.proposed || record || {}) };
    if (resource === "projects" && !record && !revision) initial.overview = { ...createBlankProjectOverview(), studioBlocks: [] };
    return initial;
  });
  const [studioOpen, setStudioOpen] = useState(resource === "projects" && Array.isArray((values.overview as RecordData | undefined)?.studioBlocks));
  const [draftId, setDraftId] = useState(revision?.id);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [step, setStep] = useState("basic");
  const [preview, setPreview] = useState(false);
  const [autoError, setAutoError] = useState("");
  const saveLock = useRef(false);
  const failedSnapshot = useRef("");
  const formRef = useRef<HTMLFormElement>(null);
  const [savedValues, setSavedValues] = useState(() => JSON.stringify(values));
  const dirty = JSON.stringify(values) !== savedValues;
  useEffect(() => {
    onDirtyChange(dirty);
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, onDirtyChange]);
  const overview = values.overview && typeof values.overview === "object" && !Array.isArray(values.overview) ? values.overview as RecordData : {};
  const setOverview = (patch: RecordData) => setValues(v => ({
    ...v, overview: { ...(v.overview && typeof v.overview === "object" && !Array.isArray(v.overview) ? v.overview : {}), ...patch }
  }));
  const operation = revision?.operation || (record ? "update" : "create");
  const imageKey = resource === "blogs" ? "cover" : resource === "services" ? "imageSrc" : "image";
  const set = (key: string, value: unknown) => setValues(v => ({ ...v, [key]: value }));
  const save = useCallback(async (submit: boolean, automatic = false) => {
    if (saveLock.current) return;
    saveLock.current = true;
    setBusy(true);
    try {
      const proposed = { ...values };
      const result = await api<{ revision: Revision }>("revisions", { action: "save", resource, operation, recordId: record?.id || revision?.recordId, revisionId: draftId, proposed });
      setDraftId(result.revision.id);
      setSavedValues(JSON.stringify(proposed));
      setAutoError("");
      if (submit) await api("revisions", { action: "submit", id: result.revision.id });
      if (!automatic) { await onSaved(); notify(submit ? "Submitted for review." : "Draft saved."); }
      if (submit) onClose(true);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not save.";
      if (automatic) { failedSnapshot.current = JSON.stringify(values); setAutoError(message); }
      else notify("Error: " + message);
    } finally { saveLock.current = false; setBusy(false); }
  }, [values, resource, operation, record?.id, revision?.recordId, draftId, onSaved, notify, onClose]);
  useEffect(() => {
    if (resource !== "projects" || !dirty || busy || uploads || display(values.title).trim().length < 3) return;
    if (failedSnapshot.current === JSON.stringify(values)) return;
    const timer = window.setTimeout(() => void save(false, true), 5000);
    return () => window.clearTimeout(timer);
  }, [resource, dirty, busy, uploads, values, save]);
  async function imageFile(file?: File) {
    if (!file) return;
    setUploads(n => n + 1);
    try { const result = await upload("media", file, resource); set(imageKey, result.url); notify("Image uploaded."); }
    catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Upload failed.")); } finally { setUploads(n => n - 1); }
  }
  async function uploadProjectImage(file: File) {
    setUploads(n => n + 1);
    try { return (await upload("media", file, "projects")).url || ""; }
    finally { setUploads(n => n - 1); }
  }
  const projectSections = resource === "projects" ? resolveProjectSections(
    Array.isArray(overview.sections) ? overview.sections as ProjectSection[] : undefined,
    Array.isArray(overview.blocks) ? overview.blocks as { image: string; imageAlt: string }[] : []
  ) : [];
  const studioBlocks = Array.isArray(overview.studioBlocks) ? overview.studioBlocks as StudioBlock[] : [];
  function openStudio() {
    if (!Array.isArray(overview.studioBlocks)) {
      const hasSections = Array.isArray(overview.sections);
      if (!hasSections && !window.confirm("Convert this legacy project to Studio? Its current layout may change. Review the preview before submitting.")) return;
      const legacy = Array.isArray(overview.blocks) ? overview.blocks as { image?: string; imageAlt?: string; heading?: string; body?: string }[] : [];
      const blocks: StudioBlock[] = hasSections
        ? projectSections.filter(s => s.enabled).map(s => ({ id: crypto.randomUUID(), type: "section", sectionId: s.id }))
        : legacy.flatMap(b => [
          ...(b.heading || b.body ? [{ id: crypto.randomUUID(), type: "text" as const, heading: b.heading, body: b.body }] : []),
          ...(b.image ? [{ id: crypto.randomUUID(), type: "image" as const, images: [{ src: b.image, alt: b.imageAlt || "" }] }] : []),
        ]);
      setOverview({ studioBlocks: blocks, ...(hasSections ? {} : { sections: projectSections }) });
    }
    setStudioOpen(true);
  }
  async function uploadStudio(file: File, artwork: boolean) {
    setUploads(n => n + 1);
    try { return (await upload("media", file, "projects", artwork ? "project-artwork" : undefined)).url || ""; }
    finally { setUploads(n => n - 1); }
  }
  const field = (key: string, label: string, required = false) => <WorkspaceLabel>{label}<WorkspaceInput required={required} value={display(values[key])} onChange={e => set(key, e.target.value)} /></WorkspaceLabel>;
  const submitForm = (e: FormEvent) => {
    e.preventDefault();
    if (resource === "projects" && display(values.title).trim().length < 3) { goToStep("basic"); notify("Error: Enter a project title with at least 3 characters."); return; }
    if (!busy && !uploads) void save(false);
  };
  const stepIndex = projectSteps.findIndex(item => item.id === step);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  function goToStep(id: string) {
    setStep(id);
    window.requestAnimationFrame(() => { stepHeading.current?.focus({ preventScroll: true }); stepHeading.current?.scrollIntoView({ block: "nearest" }); });
  }
  function progress(id: string) {
    if (id === "basic") return display(values.title).trim().length >= 3 ? "Done" : "To do";
    if (id === "content") return display(values.description).replace(/<[^>]*>/g, "").trim() ? "Done" : "To do";
    if (id === "media") return display(values.image) ? "Done" : "To do";
    if (id === "details") return display(overview.heroImage) ? "Done" : "To do";
    const section = projectSections.find(item => item.id === id.slice(8));
    if (!section?.enabled) return "Skipped";
    const hasHeading = section.id === "closing" || Boolean(section.heading.trim());
    const hasImages = section.images.every(image => Boolean(image.src));
    if (hasHeading && hasImages) return "Done";
    return section.heading || section.body || section.images.some(image => image.src) ? "Started" : "To do";
  }
  function submitProject() {
    if (resource === "projects" && display(values.title).trim().length < 3) {
      if (!studioOpen) goToStep("basic"); notify("Error: Enter a project title with at least 3 characters in Settings."); return;
    }
    if (formRef.current?.reportValidity()) void save(true);
  }
  if (resource === "projects" && studioOpen) return <WorkspaceCard className="tw-card">
    <div className="tw-between"><div><div className="tw-eyebrow">Projects / Studio</div><h2>Project Studio</h2></div>
      <div className="tw-actions"><WorkspaceButton type="button" className="tw-secondary" onClick={() => setPreview(true)}>Preview project</WorkspaceButton>
        <WorkspaceButton type="button" className="tw-secondary" disabled={busy || uploads > 0} onClick={() => onClose()}>Close</WorkspaceButton></div></div>
    <form ref={formRef} className="tw-form" onSubmit={submitForm}>
      <ProjectStudioEditor values={values} overview={overview} sections={projectSections} blocks={studioBlocks} setField={set} setOverview={setOverview}
        uploadArtwork={file => uploadStudio(file, true)} uploadCover={file => uploadStudio(file, false)} />
      <div className="ws-editor-actions"><span role="status">{busy ? "Saving…" : uploads ? "Uploading…" : autoError && dirty ? `Autosave failed · ${autoError}` : dirty ? "Unsaved changes" : "Draft up to date"}</span>
        <div className="tw-actions"><WorkspaceButton type="button" disabled={busy || uploads > 0} onClick={() => { if (display(values.title).trim().length < 3) { notify("Add a project title in Settings first."); return; } void save(false); }}>Save draft</WorkspaceButton>
          {canSubmit && <WorkspaceButton type="button" className="tw-secondary" disabled={busy || uploads > 0} onClick={submitProject}>Submit for review</WorkspaceButton>}</div></div>
    </form>
    {preview && <ProjectDraftPreview values={values} overview={overview} sections={projectSections} onClose={() => setPreview(false)} />}
  </WorkspaceCard>;
  return <WorkspaceCard className="tw-card"><div className="tw-between"><div><div className="tw-eyebrow">{resource} / {operation}</div><h2>{operation === "create" ? "New content" : "Edit content"}</h2></div><div className="tw-actions">{resource === "projects" && <WorkspaceButton type="button" className="tw-secondary" onClick={openStudio}>Open Project Studio</WorkspaceButton>}{resource === "projects" && <WorkspaceButton type="button" className="tw-secondary" onClick={() => setPreview(true)}>Preview project</WorkspaceButton>}<WorkspaceButton type="button" className="tw-secondary" disabled={busy || uploads > 0} onClick={() => onClose()}>Close</WorkspaceButton></div></div>
    <form ref={formRef} className="tw-form" onSubmit={submitForm}>
      {resource === "projects" && <div className="ws-project-editor">
        <nav className="ws-project-nav" aria-label="Project editor sections"><strong>Sections</strong>
          {projectSteps.map(item => <button key={item.id} type="button" aria-current={step === item.id ? "step" : undefined} onClick={() => goToStep(item.id)}><span>{item.label}</span><small>{progress(item.id)}</small></button>)}
        </nav>
        <div className="ws-project-mobile-nav"><label>Section<select value={step} onChange={e => goToStep(e.target.value)}>{projectSteps.map(item => <option key={item.id} value={item.id}>{item.label} · {progress(item.id)}</option>)}</select></label></div>
      </div>}
      <div className={resource === "projects" ? "ws-project-step-content" : "ws-other-editor-fields"}>
      {resource === "projects" && <h3 ref={stepHeading} tabIndex={-1} className="ws-project-step-heading">{projectSteps[stepIndex]?.label}</h3>}
      {(resource !== "projects" || step === "basic") && <details className="ws-editor-section" open><summary>Basic information</summary><div className="ws-editor-fields">
      {field("title", "Title", true)}
      {resource !== "services" && field("slug", "URL slug (optional)")}
      {resource === "projects" && <>{field("category", "Category")}<WorkspaceLabel>Tags (comma separated)<WorkspaceInput value={display(values.tags)} onChange={e => set("tags", e.target.value.split(",").map(s => s.trimStart()))} /></WorkspaceLabel></>}
      {resource === "blogs" && <>{field("description", "Excerpt")}{field("tags", "Tags (comma separated)")}{field("author", "Author")}{field("authorImage", "Author image URL")}</>}
      </div></details>}
      {(resource !== "projects" || step === "content") && <details className="ws-editor-section" open><summary>Content</summary><div className="ws-editor-fields">
      {resource !== "blogs" && <div><span className="tw-field-label">Description</span><RichTextEditor teamResource={resource} value={display(values.description)} onChange={v => set("description", v)} /></div>}
      {resource === "blogs" && <div><span className="tw-field-label">Article body</span><RichTextEditor compact teamResource="blogs" value={display(values.bodyHtml)} onChange={v => set("bodyHtml", v)} /></div>}
      {resource === "services" && <WorkspaceLabel>Features (one per line)<WorkspaceTextarea value={Array.isArray(values.bullets) ? values.bullets.join("\n") : ""} onChange={e => set("bullets", e.target.value.split("\n"))} /></WorkspaceLabel>}
      </div></details>}
      {(resource !== "projects" || step === "media") && <details className="ws-editor-section" open><summary>Images & media</summary><div className="ws-editor-fields">
      {resource === "projects" ? <>
        <ProjectImageChecklist sections={projectSections} cover={display(values.image)} hero={display(overview.heroImage)} />
        <ProjectImageUpload label="Project card cover" src={display(values.image)} spec={projectCoverSpec}
          onChange={src => set("image", src)} onUpload={uploadProjectImage} />
      </> : <>{field(imageKey, "Image URL")}
      <WorkspaceLabel>Upload image (JPEG, PNG or WebP, max 3 MB)<WorkspaceInput type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void imageFile(e.target.files?.[0])} /></WorkspaceLabel>
      {display(values[imageKey]) && <img className="tw-preview" src={display(values[imageKey])} alt="Content preview" />}</>}
      {resource !== "blogs" && field("imageAlt", "Image alt text")}
      </div></details>}
      {resource === "blogs" && <details className="ws-editor-section"><summary>SEO settings</summary><div className="ws-editor-fields">{field("seoTitle", "SEO title")}{field("metaDescription", "Meta description")}</div></details>}
      {resource === "projects" && (step === "details" || step.startsWith("section:")) && <div className="tw-stack">
        {step === "details" && <>
          {(["client", "duration", "industry", "year", "tools", "behanceUrl", "liveUrl", "heroImageAlt", "headingFont", "bodyFont"] as const).map(key =>
            <WorkspaceLabel key={key}>{({ client: "Client", duration: "Duration", industry: "Industry", year: "Year", tools: "Tools (comma separated)", behanceUrl: "Behance URL", liveUrl: "Live preview URL", heroImage: "Hero image URL", heroImageAlt: "Hero image alt text", headingFont: "Heading font", bodyFont: "Body font" })[key]}
              <WorkspaceInput value={display(overview[key])} onChange={e => setOverview({ [key]: e.target.value })} /></WorkspaceLabel>)}
          <ProjectImageUpload label="Project overview artwork" src={display(overview.heroImage)} spec={projectHeroSpec}
            onChange={src => setOverview({ heroImage: src })} onUpload={uploadProjectImage} />
        </>}
          {step.startsWith("section:") && <ProjectSectionsEditor teamMode selectedSection={step.slice(8)} sections={Array.isArray(overview.sections) ? overview.sections as ProjectSection[] : undefined}
            blocks={Array.isArray(overview.blocks) ? overview.blocks as { image: string; imageAlt: string }[] : []}
            onChange={sections => setOverview({ sections })}
            onImageChange={(sectionId, slot, src) => setValues(v => {
              const current = v.overview && typeof v.overview === "object" ? v.overview as RecordData : {};
              const sections = resolveProjectSections(Array.isArray(current.sections) ? current.sections as ProjectSection[] : undefined,
                Array.isArray(current.blocks) ? current.blocks as { image: string; imageAlt: string }[] : []);
              return { ...v, overview: { ...current, sections: sections.map(s => s.id === sectionId
                ? { ...s, images: s.images.map((image, i) => i === slot ? { ...image, src } : image) } : s) } };
            })}
            imageUpload={(src, _guidance, uploaded, _removed, spec) => <ProjectImageUpload
              label={spec.label} src={src} spec={spec} onChange={uploaded} onUpload={uploadProjectImage} />} />}
        </div>}
      {resource === "projects" && <div className="ws-step-actions"><WorkspaceButton type="button" className="tw-secondary" disabled={stepIndex === 0} onClick={() => goToStep(projectSteps[stepIndex - 1].id)}>Previous</WorkspaceButton><WorkspaceButton type="button" className="tw-secondary" disabled={stepIndex === projectSteps.length - 1} onClick={() => goToStep(projectSteps[stepIndex + 1].id)}>Next section</WorkspaceButton></div>}
      </div>
      <div className="ws-editor-actions"><span role="status">{busy ? "Saving…" : autoError && dirty ? `Autosave failed · ${autoError}` : dirty ? "Unsaved changes" : resource === "projects" && draftId ? "Draft saved" : "No unsaved changes"}</span><div className="tw-actions"><WorkspaceButton disabled={busy || uploads > 0} type="button" onClick={() => { if (resource === "projects" && display(values.title).trim().length < 3) { goToStep("basic"); notify("Error: Enter a project title with at least 3 characters."); return; } void save(false); }}>Save draft</WorkspaceButton>{canSubmit && <WorkspaceButton type="button" disabled={busy || uploads > 0} className="tw-secondary" onClick={submitProject}>Submit for review</WorkspaceButton>}</div></div>
    </form>
    {preview && <ProjectDraftPreview values={values} overview={overview} sections={projectSections} onClose={() => setPreview(false)} />}
  </WorkspaceCard>;
}
