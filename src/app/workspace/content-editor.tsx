"use client";
import { useRef, useState, type FormEvent } from "react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ProjectSectionsEditor } from "@/components/admin/project-sections-editor";
import type { ProjectSection } from "@/lib/project-sections";
import { api, display, upload, type RecordData, type Resource, type Revision } from "./shared";

const empty: Record<Resource, RecordData> = {
  projects: { title: "", description: "", category: "", tags: [], image: "", imageAlt: "", slug: "" },
  blogs: { title: "", slug: "", description: "", tags: "", cover: "", author: "", authorImage: "", bodyHtml: "<p></p>", seoTitle: "", metaDescription: "" },
  services: { title: "", description: "", bullets: [], imageSrc: "", imageAlt: "" },
};
export function ContentEditor({ resource, record, revision, canSubmit, onClose, onSaved, notify }: {
  resource: Resource; record?: RecordData; revision?: Revision; canSubmit: boolean; onClose: () => void; onSaved: () => Promise<void>; notify: (s: string) => void;
}) {
  const [values, setValues] = useState<RecordData>({ ...empty[resource], ...(revision?.proposed || record || {}) });
  const [draftId, setDraftId] = useState(revision?.id);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const overview = values.overview && typeof values.overview === "object" && !Array.isArray(values.overview) ? values.overview as RecordData : {};
  const setOverview = (patch: RecordData) => set("overview", { ...overview, ...patch });
  const operation = revision?.operation || (record ? "update" : "create");
  const imageKey = resource === "blogs" ? "cover" : resource === "services" ? "imageSrc" : "image";
  const set = (key: string, value: unknown) => setValues(v => ({ ...v, [key]: value }));
  async function save(submit: boolean) {
    setBusy(true);
    try {
      let proposed = { ...values };
      const result = await api<{ revision: Revision }>("revisions", { action: "save", resource, operation, recordId: record?.id || revision?.recordId, revisionId: draftId, proposed });
      setDraftId(result.revision.id);
      if (submit) await api("revisions", { action: "submit", id: result.revision.id });
      await onSaved(); notify(submit ? "Submitted for review." : "Draft saved.");
      if (submit) onClose();
    } catch (e) { notify(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }
  async function imageFile(file?: File) {
    if (!file) return;
    setBusy(true);
    try { const result = await upload("media", file, resource); set(imageKey, result.url); notify("Image uploaded."); }
    catch (e) { notify(e instanceof Error ? e.message : "Upload failed."); } finally { setBusy(false); }
  }
  const field = (key: string, label: string, required = false) => <label>{label}<input required={required} value={display(values[key])} onChange={e => set(key, e.target.value)} /></label>;
  const submitForm = (e: FormEvent) => { e.preventDefault(); void save(false); };
  return <section className="tw-card"><div className="tw-between"><div><div className="tw-eyebrow">{resource} / {operation}</div><h2>{operation === "create" ? "New content" : "Edit content"}</h2></div><button className="tw-secondary" onClick={onClose}>Close</button></div>
    <form ref={formRef} className="tw-form" onSubmit={submitForm}>
      {field("title", "Title", true)}
      {resource !== "services" && field("slug", "URL slug (optional)")}
      {resource === "projects" && <>{field("category", "Category")}<label>Tags (comma separated)<input value={display(values.tags)} onChange={e => set("tags", e.target.value.split(",").map(s => s.trimStart()))} /></label></>}
      {resource === "blogs" && <>{field("description", "Excerpt")}{field("tags", "Tags (comma separated)")}{field("author", "Author")}{field("authorImage", "Author image URL")}</>}
      {resource !== "blogs" && <div><span className="tw-field-label">Description</span><RichTextEditor teamResource={resource} value={display(values.description)} onChange={v => set("description", v)} /></div>}
      {resource === "blogs" && <div><span className="tw-field-label">Article body</span><RichTextEditor teamResource="blogs" value={display(values.bodyHtml)} onChange={v => set("bodyHtml", v)} /></div>}
      {resource === "services" && <label>Features (one per line)<textarea value={Array.isArray(values.bullets) ? values.bullets.join("\n") : ""} onChange={e => set("bullets", e.target.value.split("\n"))} /></label>}
      {field(imageKey, "Image URL")}
      <label>Upload image (JPEG, PNG or WebP, max 3 MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void imageFile(e.target.files?.[0])} /></label>
      {display(values[imageKey]) && <img className="tw-preview" src={display(values[imageKey])} alt="Content preview" />}
      {resource !== "blogs" && field("imageAlt", "Image alt text")}
      {resource === "blogs" && <>{field("seoTitle", "SEO title")}{field("metaDescription", "Meta description")}</>}
      {resource === "projects" && <details className="tw-project-details"><summary>Project Overview sections</summary>
        <div className="tw-stack">
          {(["client", "duration", "industry", "year", "tools", "behanceUrl", "liveUrl", "heroImage", "heroImageAlt", "headingFont", "bodyFont"] as const).map(key =>
            <label key={key}>{({ client: "Client", duration: "Duration", industry: "Industry", year: "Year", tools: "Tools (comma separated)", behanceUrl: "Behance URL", liveUrl: "Live preview URL", heroImage: "Hero image URL", heroImageAlt: "Hero image alt text", headingFont: "Heading font", bodyFont: "Body font" })[key]}
              <input value={display(overview[key])} onChange={e => setOverview({ [key]: e.target.value })} /></label>)}
          <label>Upload hero image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
            const file = e.target.files?.[0]; if (!file) return;
            try { const result = await upload("media", file, "projects"); setOverview({ heroImage: result.url }); notify("Hero image uploaded."); }
            catch (err) { notify(err instanceof Error ? err.message : "Upload failed."); }
          }} /></label>
          <ProjectSectionsEditor teamMode sections={Array.isArray(overview.sections) ? overview.sections as ProjectSection[] : undefined}
            blocks={Array.isArray(overview.blocks) ? overview.blocks as { image: string; imageAlt: string }[] : []}
            onChange={sections => setOverview({ sections })}
            imageUpload={(src, guidance, uploaded, removed) => <div className="tw-stack"><small>{guidance}</small>
              <input aria-label="Image URL" value={src} onChange={e => uploaded(e.target.value)} />
              <input aria-label="Upload section image" type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
                const file = e.target.files?.[0]; if (!file) return;
                try { const result = await upload("media", file, "projects"); uploaded(result.url || ""); notify("Image uploaded."); }
                catch (err) { notify(err instanceof Error ? err.message : "Upload failed."); }
              }} />
              {src && <button type="button" className="tw-secondary" onClick={() => removed(src, false)}>Clear image</button>}
            </div>} />
        </div></details>}
      <div className="tw-actions"><button disabled={busy}>Save draft</button>{canSubmit && <button type="button" disabled={busy} className="tw-secondary" onClick={() => { if (formRef.current?.reportValidity()) void save(true); }}>Save & submit</button>}</div>
    </form>
  </section>;
}
