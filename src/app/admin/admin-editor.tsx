"use client";

import { useEffect, useRef, useState } from "react";
import type { SiteContent } from "@/lib/site-content";

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type EditorSection = { id: string; label: string; path: string[]; group: string; allowImageUpload?: boolean };
const sectionGroups: { id: string; label: string; sections: EditorSection[] }[] = [
  { id: "home", label: "Home", sections: [
    { id: "hero", label: "Hero", path: ["hero"], group: "home" },
    { id: "trusted", label: "Trusted by", path: ["trusted"], group: "home" },
    { id: "intro", label: "Introduction", path: ["intro"], group: "home" },
    { id: "portfolio", label: "Portfolio gallery", path: ["portfolio"], group: "home" },
    { id: "services", label: "Services", path: ["services"], group: "home" },
    { id: "process", label: "Project process", path: ["process"], group: "home" },
    { id: "cta", label: "CTA & socials", path: ["cta"], group: "home" },
    { id: "video", label: "Intro video", path: ["video"], group: "home" },
    { id: "about", label: "About us", path: ["about"], group: "home" },
    { id: "caseStudies", label: "Case studies", path: ["caseStudies"], group: "home" },
    { id: "why", label: "Why choose us", path: ["why"], group: "home" },
    { id: "testimonials", label: "Testimonials", path: ["testimonials"], group: "home" },
    { id: "faq", label: "FAQ", path: ["faq"], group: "home" },
    { id: "contact", label: "Contact & form", path: ["contact"], group: "home" },
    { id: "footer", label: "Footer", path: ["footer"], group: "home" },
  ] },
  { id: "servicesPage", label: "Services", sections: [
    { id: "servicePage.overview", label: "Overview", path: ["servicePage", "overview"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.services", label: "Service list", path: ["servicePage", "services"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.process", label: "Project process", path: ["servicePage", "process"], group: "servicesPage" },
    { id: "servicePage.cta", label: "CTA & socials", path: ["servicePage", "cta"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.faq", label: "FAQ", path: ["servicePage", "faq"], group: "servicesPage" },
    { id: "servicePage.contact", label: "Contact & form", path: ["servicePage", "contact"], group: "servicesPage" },
    { id: "servicePage.footer", label: "Footer", path: ["servicePage", "footer"], group: "servicesPage", allowImageUpload: true },
  ] },
  { id: "other", label: "Other", sections: [
    { id: "navigation", label: "Navigation", path: ["navigation"], group: "other" },
    { id: "seo", label: "SEO & page settings", path: ["seo"], group: "other" },
  ] },
];
const editorSections = sectionGroups.flatMap((group) => group.sections);
const inputClass = "mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";
const cardClass = "rounded-xl border border-border bg-card text-card-foreground shadow-sm";

function titleFor(key: string) { return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (s) => s.toUpperCase()); }
function isObject(value: JsonValue): value is { [key: string]: JsonValue } { return Boolean(value) && typeof value === "object" && !Array.isArray(value); }

function VideoUpload({ src, onUploaded, onDeleted }: { src: string; onUploaded: (src: string) => void; onDeleted: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const upload = async (file?: File) => {
    if (!file) return;
    const form = new FormData(); form.set("video", file);
    setUploading(true); setMessage("");
    try {
      const response = await fetch("/api/admin/video", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Upload failed.");
      onUploaded(result.src);
      setMessage(`${result.fileName} uploaded. Save changes to publish it.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setUploading(false); }
  };
  const remove = async () => {
    const match = /^\/api\/media\/videos\/([0-9a-f-]{36})$/i.exec(src);
    if (!match) {
      onDeleted();
      setMessage("Video removed from the selection. Save changes to publish.");
      return;
    }
    if (!window.confirm("Delete this uploaded video? This cannot be undone.")) return;
    setDeleting(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/video/${match[1]}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not delete the video.");
      onDeleted();
      setMessage(result.unpublished ? "Video deleted and removed from the homepage." : "Uploaded video deleted.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete the video."); }
    finally { setDeleting(false); }
  };
  return <section className="mb-5 space-y-3 rounded-lg border border-border bg-muted/20 p-4">
    <div><h3 className="text-sm font-semibold">Upload intro video</h3><p className="mt-1 text-xs text-muted-foreground">MP4, WebM, or Ogg · up to 50 MB. The uploaded file is stored with this site’s database.</p></div>
    <div className="flex flex-wrap items-center gap-2">
      <label className="inline-flex cursor-pointer items-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 has-[input:disabled]:cursor-wait has-[input:disabled]:opacity-60">{uploading ? "Uploading…" : "Choose video"}<input className="sr-only" type="file" accept="video/mp4,video/webm,video/ogg,.mp4,.webm,.ogg" disabled={uploading || deleting} onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label>
      {src && <button type="button" disabled={uploading || deleting} onClick={remove} className="inline-flex items-center rounded-md border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-wait disabled:opacity-60">{deleting ? "Deleting…" : "Delete video"}</button>}
    </div>
    {message && <p role="status" className={`text-sm ${message.includes("uploaded") || message.includes("deleted") || message.includes("removed") ? "text-emerald-600" : "text-destructive"}`}>{message}</p>}
    {src && <div><p className="mb-2 text-xs font-medium text-muted-foreground">Current selection preview</p><video className="max-h-72 w-full rounded-lg bg-black" src={src} controls playsInline preload="metadata" /></div>}
  </section>;
}

function ImageUpload({ src, onUploaded, onDeleted }: { src: string; onUploaded: (src: string) => void; onDeleted: (src: string, deleted: boolean) => void }) {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const upload = async (file?: File) => {
    if (!file) return;
    const form = new FormData(); form.set("image", file);
    setUploading(true); setMessage("");
    try {
      const response = await fetch("/api/admin/image", { method: "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Image upload failed.");
      onUploaded(result.src);
      setMessage(`${result.fileName} uploaded. Save changes to publish it.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Image upload failed."); }
    finally { setUploading(false); }
  };
  const remove = async () => {
    const match = /^\/api\/media\/images\/([0-9a-f-]{36})$/i.exec(src);
    if (!match) {
      onDeleted(src, false);
      setMessage("Image removed from this field. Save changes to publish.");
      return;
    }
    if (!window.confirm("Delete this uploaded image and remove it anywhere it is used on the site? This cannot be undone.")) return;
    setDeleting(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/image/${match[1]}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not delete the image.");
      onDeleted(src, true);
      setMessage("Uploaded image deleted and removed from saved content.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete the image."); }
    finally { setDeleting(false); }
  };
  return <div className="mt-2 flex flex-wrap items-center gap-3">
    {src && <img src={src} alt="Current image preview" className="max-h-32 max-w-56 rounded-md border border-border object-contain" />}
    <label className="inline-flex cursor-pointer items-center rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-accent has-[input:disabled]:cursor-wait has-[input:disabled]:opacity-60">{uploading ? "Uploading…" : "Upload image"}<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading || deleting} onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label>
    {src && <button type="button" disabled={uploading || deleting} onClick={remove} className="inline-flex items-center rounded-md border border-destructive/40 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:cursor-wait disabled:opacity-60">{deleting ? "Deleting…" : /^\/api\/media\/images\//i.test(src) ? "Delete image" : "Remove image"}</button>}
    {message && <span role="status" className={`text-xs ${message.includes("uploaded") || message.includes("deleted") || message.includes("removed") ? "text-emerald-600" : "text-destructive"}`}>{message}</span>}
  </div>;
}

function FieldEditor({ value, path, onChange, onRemove, allowImageUpload = false, onImageDeleted }: { value: JsonValue; path: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void; onRemove?: () => void; allowImageUpload?: boolean; onImageDeleted?: (src: string) => void }) {
  const key = String(path[path.length - 1] ?? "Content");
  if (Array.isArray(value)) {
    return <div className="space-y-3 rounded-lg border border-border/70 p-3">
      <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{titleFor(key)} <span className="text-xs text-muted-foreground">({value.length})</span></span><button type="button" className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => onChange(path, [...value, value.length ? structuredClone(value[value.length - 1]) : ""])}>Add item</button></div>
      {value.map((item, index) => <div className="relative rounded-lg bg-muted/35 p-3 pr-10" key={index}><FieldEditor value={item} path={[...path, index]} onChange={onChange} onRemove={() => onChange(path, value.filter((_, i) => i !== index))} allowImageUpload={allowImageUpload} onImageDeleted={onImageDeleted} /><button type="button" disabled={value.length === 1} aria-label={`Remove ${titleFor(key)} item ${index + 1}`} className="absolute right-2 top-2 rounded-md px-2 py-1 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-30" onClick={() => onChange(path, value.filter((_, i) => i !== index))}>Remove</button></div>)}
    </div>;
  }
  if (isObject(value)) return <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">{titleFor(key)}</legend><div className="space-y-3">{Object.entries(value).map(([childKey, childValue]) => <FieldEditor key={childKey} value={childValue} path={[...path, childKey]} onChange={onChange} allowImageUpload={allowImageUpload} onImageDeleted={onImageDeleted} />)}</div></fieldset>;
  const id = path.join("-");
  if (typeof value === "boolean") return <label htmlFor={id} className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5 text-sm"><span>{titleFor(key)}</span><input id={id} type="checkbox" checked={value} onChange={(event) => onChange(path, event.target.checked)} className="size-4 accent-primary" /></label>;
  const imageField = allowImageUpload && typeof value === "string" && (/(?:imageSrc|brandMark|wordmark|^src$)/i.test(key) || path.includes("artPieces"));
  return <div className="block text-sm font-medium"><label htmlFor={id}>{titleFor(key)}</label>
    {typeof value === "number" ? <input id={id} className={inputClass} type="number" value={value} onChange={(event) => onChange(path, Number(event.target.value))} /> :
      key === "description" || key === "quote" || key === "heading" || key === "headline" || key === "text" || key === "answer" || (typeof value === "string" && (value.length > 160 || value.includes("\n"))) ? <textarea id={id} className={`${inputClass} min-h-24 resize-y`} value={value ?? ""} onChange={(event) => onChange(path, event.target.value)} /> :
        <input id={id} className={inputClass} type="text" value={value ?? ""} onChange={(event) => onChange(path, event.target.value)} />}
    {imageField && <ImageUpload src={value} onUploaded={(src) => onChange(path, src)} onDeleted={(src, deleted) => {
      if (deleted && onImageDeleted) onImageDeleted(src);
      else onChange(path, "");
    }} />}
  </div>;
}

export function AdminEditor({ initialContent }: { initialContent: SiteContent }) {
  const [content, setContent] = useState(initialContent as unknown as JsonValue);
  const savedContent = useRef(initialContent as unknown as JsonValue);
  const [active, setActive] = useState("hero");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const activeSection = editorSections.find((section) => section.id === active) ?? editorSections[0];

  useEffect(() => {
    fetch("/api/admin/content", { cache: "no-store" }).then(async (response) => {
      if (response.status === 401) { window.location.assign("/admin"); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setContent(data.content);
      savedContent.current = data.content;
      setSavedAt(data.updatedAt);
    }).catch((error: Error) => setStatus(error.message));
  }, []);

  const updateAtPath = (path: (string | number)[], nextValue: JsonValue) => {
    setContent((current) => {
      const root = structuredClone(current) as JsonValue;
      let node = root;
      for (const part of path.slice(0, -1)) node = (node as Record<string | number, JsonValue>)[part];
      (node as Record<string | number, JsonValue>)[path[path.length - 1]] = nextValue;
      return root;
    });
    setStatus("Unsaved changes");
  };

  const clearDeletedImageReferences = (src: string) => {
    const clear = (value: JsonValue): JsonValue => {
      if (value === src) return "";
      if (Array.isArray(value)) return value.map(clear);
      if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, clear(child)]));
      return value;
    };
    setContent((current) => clear(current));
    savedContent.current = clear(savedContent.current);
    setStatus("Image deleted. Save any remaining edits when ready.");
  };

  const save = async () => {
    setSaving(true); setStatus("");
    try {
      const response = await fetch("/api/admin/content", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(content) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save changes.");
      const oldVideo = isObject(savedContent.current) && isObject(savedContent.current.video) ? savedContent.current.video.src : null;
      const newVideo = isObject(content) && isObject(content.video) ? content.video.src : null;
      savedContent.current = structuredClone(content);
      setSavedAt(result.updatedAt); setStatus("Changes saved");
      if (typeof oldVideo === "string" && oldVideo !== newVideo) {
        const match = /^\/api\/media\/videos\/([0-9a-f-]{36})$/i.exec(oldVideo);
        if (match) await fetch(`/api/admin/video/${match[1]}`, { method: "DELETE" });
      }
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not save changes."); }
    finally { setSaving(false); }
  };

  const logout = async () => { await fetch("/api/admin/logout", { method: "POST" }); window.location.assign("/admin"); };
  const filteredGroups = sectionGroups.map((group) => ({
    ...group,
    sections: group.sections.filter((section) => `${group.label} ${section.label}`.toLowerCase().includes(query.toLowerCase())),
  })).filter((group) => group.sections.length > 0);
  const activeValue = activeSection.path.reduce<JsonValue | undefined>((value, part) => isObject(value as JsonValue) ? (value as { [key: string]: JsonValue })[part] : undefined, content);

  return <div className="min-h-screen bg-background text-foreground">
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur md:px-8">
      <div className="flex items-center gap-3"><div className="grid size-9 place-items-center rounded-lg bg-primary font-bold text-primary-foreground">CF</div><div><p className="text-sm font-semibold">CoDesign Forge</p><p className="text-xs text-muted-foreground">Website content</p></div></div>
      <div className="flex items-center gap-2"><a className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent" href={activeSection.group === "servicesPage" ? "/services" : "/home"} target="_blank" rel="noreferrer">Preview site ↗</a><button className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent" onClick={logout}>Sign out</button></div>
    </header>
    <div className="mx-auto grid max-w-[1440px] gap-6 p-4 md:grid-cols-[240px_minmax(0,1fr)] md:p-8">
      <aside className="space-y-4 md:sticky md:top-24 md:h-[calc(100vh-7rem)] md:overflow-auto">
        <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a section…" aria-label="Find a section" />
        <nav aria-label="Website pages" className="space-y-2">
          {filteredGroups.map((group) => <details key={group.id} open={group.id === activeSection.group} className="rounded-lg border border-border bg-card">
            <summary className="cursor-pointer list-none px-3 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">{group.label}<span className="float-right text-muted-foreground">{group.sections.length}</span></summary>
            <div className="space-y-1 border-t border-border p-2">{group.sections.map((section) => <button type="button" onClick={() => setActive(section.id)} key={section.id} className={`w-full rounded-md px-3 py-2 text-left text-sm font-medium transition ${active === section.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>{section.label}</button>)}</div>
          </details>)}
        </nav>
        <div className={`${cardClass} hidden p-4 text-xs leading-5 text-muted-foreground md:block`}>Edit copy, links, image paths, labels and list items for the entire site. Layout and animation stay in the site components.</div>
      </aside>
      <main className="min-w-0">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm text-muted-foreground">{sectionGroups.find((group) => group.id === activeSection.group)?.label} page / Content editor</p><h1 className="mt-1 text-2xl font-semibold tracking-tight">{activeSection.label}</h1></div><button type="button" disabled={saving} onClick={save} className="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 disabled:cursor-wait disabled:opacity-60">{saving ? "Saving…" : "Save changes"}</button></div>
        {status && <div role="status" className={`mb-4 rounded-lg border px-4 py-3 text-sm ${status.includes("saved") || status.includes("deleted") ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : status.includes("Unsaved") ? "border-amber-500/30 bg-amber-500/10 text-amber-700" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>{status}</div>}
        <section className={`${cardClass} p-4 md:p-6`}><div className="mb-5 flex items-center justify-between border-b border-border pb-4"><div><h2 className="text-base font-semibold">{activeSection.label}</h2><p className="mt-1 text-sm text-muted-foreground">Update this section’s published content.</p></div><span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">Live content</span></div>
          {activeSection.id === "video" && isObject(content) && <VideoUpload src={String((content.video as Record<string, JsonValue>)?.src ?? "")} onUploaded={(src) => updateAtPath(["video", "src"], src)} onDeleted={() => updateAtPath(["video", "src"], "")} />}
          <div className="space-y-5">{activeValue !== undefined && <FieldEditor value={activeValue} path={activeSection.path} onChange={updateAtPath} allowImageUpload={Boolean(activeSection.allowImageUpload)} onImageDeleted={clearDeletedImageReferences} />}</div>
        </section>
        <p className="mt-4 text-xs text-muted-foreground">{savedAt ? `Last saved ${new Date(savedAt).toLocaleString()}` : "Content will be saved to the website database."}</p>
      </main>
    </div>
  </div>;
}
