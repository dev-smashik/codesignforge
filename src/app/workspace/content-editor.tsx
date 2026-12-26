"use client";
import { useRef, useState, type FormEvent } from "react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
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
  const [advanced, setAdvanced] = useState(false);
  const [overview, setOverview] = useState(JSON.stringify(values.overview ?? {}, null, 2));
  const operation = revision?.operation || (record ? "update" : "create");
  const imageKey = resource === "blogs" ? "cover" : resource === "services" ? "imageSrc" : "image";
  const set = (key: string, value: unknown) => setValues(v => ({ ...v, [key]: value }));
  async function save(submit: boolean) {
    setBusy(true);
    try {
      let proposed = { ...values };
      if (resource === "projects" && advanced) {
        const parsed: unknown = JSON.parse(overview);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Overview must be a JSON object.");
        proposed = { ...proposed, overview: parsed };
      }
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
      {resource === "projects" && <div><button type="button" className="tw-secondary" onClick={() => setAdvanced(!advanced)}>{advanced ? "Hide" : "Edit"} project overview data</button>
        {advanced && <label>Overview JSON<textarea className="tw-code" rows={12} value={overview} onChange={e => setOverview(e.target.value)} /></label>}</div>}
      <div className="tw-actions"><button disabled={busy}>Save draft</button>{canSubmit && <button type="button" disabled={busy} className="tw-secondary" onClick={() => { if (formRef.current?.reportValidity()) void save(true); }}>Save & submit</button>}</div>
    </form>
  </section>;
}
