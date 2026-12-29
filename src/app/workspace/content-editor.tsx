"use client";
import { WorkspaceButton, WorkspaceInput, WorkspaceTextarea, WorkspaceLabel } from "./workspace-ui";
import { Card as WorkspaceCard } from "@/components/ui/card";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ProjectSectionsEditor } from "@/components/admin/project-sections-editor";
import { createBlankProjectOverview, resolveProjectSections, type ProjectSection } from "@/lib/project-sections";
import { api, display, upload, type RecordData, type Resource, type Revision } from "./shared";

const empty: Record<Resource, RecordData> = {
  projects: { title: "", description: "", category: "", tags: [], image: "", imageAlt: "", slug: "", overview: createBlankProjectOverview() },
  blogs: { title: "", slug: "", description: "", tags: "", cover: "", author: "", authorImage: "", bodyHtml: "<p></p>", seoTitle: "", metaDescription: "" },
  services: { title: "", description: "", bullets: [], imageSrc: "", imageAlt: "" },
};
export function ContentEditor({ resource, record, revision, canSubmit, onClose, onSaved, notify, onDirtyChange }: {
  resource: Resource; record?: RecordData; revision?: Revision; canSubmit: boolean; onClose: (saved?: boolean) => void; onSaved: () => Promise<void>; notify: (s: string) => void; onDirtyChange: (dirty: boolean) => void;
}) {
  const [values, setValues] = useState<RecordData>({ ...empty[resource], ...(revision?.proposed || record || {}) });
  const [draftId, setDraftId] = useState(revision?.id);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const savedValues = useRef(JSON.stringify(values));
  const dirty = JSON.stringify(values) !== savedValues.current;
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
  async function save(submit: boolean) {
    setBusy(true);
    try {
      const proposed = { ...values };
      const result = await api<{ revision: Revision }>("revisions", { action: "save", resource, operation, recordId: record?.id || revision?.recordId, revisionId: draftId, proposed });
      setDraftId(result.revision.id);
      savedValues.current = JSON.stringify(proposed);
      onDirtyChange(false);
      if (submit) await api("revisions", { action: "submit", id: result.revision.id });
      await onSaved(); notify(submit ? "Submitted for review." : "Draft saved.");
      if (submit) onClose(true);
    } catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Could not save.")); }
    finally { setBusy(false); }
  }
  async function imageFile(file?: File) {
    if (!file) return;
    setUploads(n => n + 1);
    try { const result = await upload("media", file, resource); set(imageKey, result.url); notify("Image uploaded."); }
    catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Upload failed.")); } finally { setUploads(n => n - 1); }
  }
  const field = (key: string, label: string, required = false) => <WorkspaceLabel>{label}<WorkspaceInput required={required} value={display(values[key])} onChange={e => set(key, e.target.value)} /></WorkspaceLabel>;
  const submitForm = (e: FormEvent) => { e.preventDefault(); void save(false); };
  return <WorkspaceCard className="tw-card"><div className="tw-between"><div><div className="tw-eyebrow">{resource} / {operation}</div><h2>{operation === "create" ? "New content" : "Edit content"}</h2></div><WorkspaceButton className="tw-secondary" onClick={() => onClose()}>Close</WorkspaceButton></div>
    <form ref={formRef} className="tw-form" onSubmit={submitForm}>
      <details className="ws-editor-section" open><summary>Basic information</summary><div className="ws-editor-fields">
      {field("title", "Title", true)}
      {resource !== "services" && field("slug", "URL slug (optional)")}
      {resource === "projects" && <>{field("category", "Category")}<WorkspaceLabel>Tags (comma separated)<WorkspaceInput value={display(values.tags)} onChange={e => set("tags", e.target.value.split(",").map(s => s.trimStart()))} /></WorkspaceLabel></>}
      {resource === "blogs" && <>{field("description", "Excerpt")}{field("tags", "Tags (comma separated)")}{field("author", "Author")}{field("authorImage", "Author image URL")}</>}
      </div></details>
      <details className="ws-editor-section" open><summary>Content</summary><div className="ws-editor-fields">
      {resource !== "blogs" && <div><span className="tw-field-label">Description</span><RichTextEditor teamResource={resource} value={display(values.description)} onChange={v => set("description", v)} /></div>}
      {resource === "blogs" && <div><span className="tw-field-label">Article body</span><RichTextEditor teamResource="blogs" value={display(values.bodyHtml)} onChange={v => set("bodyHtml", v)} /></div>}
      {resource === "services" && <WorkspaceLabel>Features (one per line)<WorkspaceTextarea value={Array.isArray(values.bullets) ? values.bullets.join("\n") : ""} onChange={e => set("bullets", e.target.value.split("\n"))} /></WorkspaceLabel>}
      </div></details>
      <details className="ws-editor-section" open><summary>Images & media</summary><div className="ws-editor-fields">
      {field(imageKey, "Image URL")}
      <WorkspaceLabel>Upload image (JPEG, PNG or WebP, max 3 MB)<WorkspaceInput type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void imageFile(e.target.files?.[0])} /></WorkspaceLabel>
      {display(values[imageKey]) && <img className="tw-preview" src={display(values[imageKey])} alt="Content preview" />}
      {resource !== "blogs" && field("imageAlt", "Image alt text")}
      </div></details>
      {resource === "blogs" && <details className="ws-editor-section"><summary>SEO settings</summary><div className="ws-editor-fields">{field("seoTitle", "SEO title")}{field("metaDescription", "Meta description")}</div></details>}
      {resource === "projects" && <details className="tw-project-details"><summary>Project Overview sections</summary>
        <div className="tw-stack">
          {(["client", "duration", "industry", "year", "tools", "behanceUrl", "liveUrl", "heroImage", "heroImageAlt", "headingFont", "bodyFont"] as const).map(key =>
            <WorkspaceLabel key={key}>{({ client: "Client", duration: "Duration", industry: "Industry", year: "Year", tools: "Tools (comma separated)", behanceUrl: "Behance URL", liveUrl: "Live preview URL", heroImage: "Hero image URL", heroImageAlt: "Hero image alt text", headingFont: "Heading font", bodyFont: "Body font" })[key]}
              <WorkspaceInput value={display(overview[key])} onChange={e => setOverview({ [key]: e.target.value })} /></WorkspaceLabel>)}
          <WorkspaceLabel>Upload hero image<WorkspaceInput type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
            const file = e.target.files?.[0]; if (!file) return;
            setUploads(n => n + 1);
            try { const result = await upload("media", file, "projects"); setOverview({ heroImage: result.url }); notify("Hero image uploaded."); }
            catch (err) { notify("Error: " + (err instanceof Error ? err.message : "Upload failed.")); }
            finally { setUploads(n => n - 1); }
          }} /></WorkspaceLabel>
          <ProjectSectionsEditor teamMode sections={Array.isArray(overview.sections) ? overview.sections as ProjectSection[] : undefined}
            blocks={Array.isArray(overview.blocks) ? overview.blocks as { image: string; imageAlt: string }[] : []}
            onChange={sections => setOverview({ sections })}
            onImageChange={(sectionId, slot, src) => setValues(v => {
              const current = v.overview && typeof v.overview === "object" ? v.overview as RecordData : {};
              const sections = resolveProjectSections(Array.isArray(current.sections) ? current.sections as ProjectSection[] : undefined,
                Array.isArray(current.blocks) ? current.blocks as { image: string; imageAlt: string }[] : []);
              return { ...v, overview: { ...current, sections: sections.map(s => s.id === sectionId
                ? { ...s, images: s.images.map((image, i) => i === slot ? { ...image, src } : image) } : s) } };
            })}
            imageUpload={(src, guidance, uploaded, removed) => <div className="tw-stack"><small>{guidance}</small>
              <WorkspaceInput aria-label="Image URL" value={src} onChange={e => uploaded(e.target.value)} />
              <WorkspaceInput aria-label="Upload section image" type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
                const file = e.target.files?.[0]; if (!file) return;
                setUploads(n => n + 1);
                try { const result = await upload("media", file, "projects"); uploaded(result.url || ""); notify("Image uploaded."); }
                catch (err) { notify("Error: " + (err instanceof Error ? err.message : "Upload failed.")); }
                finally { setUploads(n => n - 1); }
              }} />
              {src && <WorkspaceButton type="button" className="tw-secondary" onClick={() => removed(src, false)}>Clear image</WorkspaceButton>}
            </div>} />
        </div></details>}
      <div className="ws-editor-actions"><span role="status">{dirty ? "Unsaved changes" : "No unsaved changes"}</span><div className="tw-actions"><WorkspaceButton disabled={busy || uploads > 0}>Save draft</WorkspaceButton>{canSubmit && <WorkspaceButton type="button" disabled={busy || uploads > 0} className="tw-secondary" onClick={() => { if (formRef.current?.reportValidity()) void save(true); }}>Save & submit</WorkspaceButton>}</div></div>
    </form>
  </WorkspaceCard>;
}
