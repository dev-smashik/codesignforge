"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Clapperboard, Copy, FileText, GripVertical, Image as ImageIcon, Images, Layers, Settings, Trash2, Upload, type LucideIcon } from "lucide-react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { ProjectSectionsEditor } from "@/components/admin/project-sections-editor";
import { projectSectionSpecs, type ProjectSection } from "@/lib/project-sections";
import { studioVideoEmbed, type StudioBlock } from "@/lib/project-studio";
import { display, type RecordData } from "./shared";
import { ProjectImageUpload } from "./project-image-upload";
import { projectCoverSpec, projectHeroSpec } from "@/lib/project-sections";
import { clientUuid } from "@/lib/client-uuid";

const choices: { type: Exclude<StudioBlock["type"], "section">; label: string; icon: LucideIcon }[] = [
  { type: "image", label: "Image", icon: ImageIcon }, { type: "text", label: "Text", icon: FileText },
  { type: "grid", label: "Image grid", icon: Images }, { type: "video", label: "Video", icon: Clapperboard },
];
const makeId = clientUuid;

export function ProjectStudioEditor({ values, overview, sections, blocks, setField, setOverview, uploadArtwork, uploadCover, teamMode = true }: {
  values: RecordData; overview: RecordData; sections: ProjectSection[]; blocks: StudioBlock[];
  setField: (key: string, value: unknown) => void; setOverview: (patch: RecordData) => void;
  uploadArtwork: (file: File) => Promise<string>; uploadCover: (file: File) => Promise<string>;
  teamMode?: boolean;
}) {
  const [selected, setSelected] = useState("");
  const [panel, setPanel] = useState<"settings" | "styles" | "sections" | null>(null);
  const [dragId, setDragId] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState("");
  const [spacing, setSpacing] = useState(typeof overview.studioSpacing === "number" ? overview.studioSpacing : 16);
  const latestBlocks = useRef(blocks);
  latestBlocks.current = blocks;
  const update = (next: StudioBlock[]) => setOverview({ studioBlocks: next });
  const patch = (id: string, change: Partial<StudioBlock>) => update(latestBlocks.current.map(b => b.id === id ? { ...b, ...change } : b));
  const add = (type: StudioBlock["type"], sectionId?: string) => {
    if (blocks.length >= 100) return;
    const block: StudioBlock = { id: makeId(), type, ...(sectionId ? { sectionId } : {}),
      ...(type === "image" ? { images: [{ src: "", alt: "" }] } : {}),
      ...(type === "grid" ? { images: [{ src: "", alt: "" }, { src: "", alt: "" }] } : {}) };
    if (sectionId) setOverview({ sections: sections.map(s => s.id === sectionId ? { ...s, enabled: true } : s), studioBlocks: [...blocks, block] });
    else update([...blocks, block]);
    setSelected(block.id); setPanel(null);
  };
  const move = (id: string, to: number) => {
    const from = blocks.findIndex(b => b.id === id);
    if (from < 0 || to < 0 || to >= blocks.length || from === to) return;
    const next = [...blocks]; const [item] = next.splice(from, 1); next.splice(to, 0, item); update(next);
  };
  async function imageFile(block: StudioBlock, index: number, file?: File) {
    if (!file || uploading) return;
    setUploadError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10_000_000) {
      setUploadError("Choose a JPEG, PNG or WebP image up to 10 MB."); return;
    }
    setUploading(block.id + index);
    try {
      const src = await uploadArtwork(file);
      if (!src) throw new Error("Upload failed.");
      const current = latestBlocks.current.find(item => item.id === block.id);
      if (current) patch(block.id, { images: current.images?.map((image, i) => i === index ? { ...image, src } : image) });
    } catch (e) { setUploadError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setUploading(""); }
  }
  const field = (key: string, label: string, source: RecordData, change: (key: string, value: string) => void) =>
    <label className="studio-field">{label}<input value={display(source[key])} onChange={e => change(key, e.target.value)} /></label>;
  const tile = ({ type, label, icon: Icon }: typeof choices[number]) => <button type="button" key={type} onClick={() => add(type)}><Icon size={21} /><span>{label}</span></button>;
  return <div className="studio-shell">
    <div className="studio-canvas">
      {panel === "settings" && <section className="studio-panel"><header><h3>Project settings</h3><button type="button" onClick={() => setPanel(null)}>Close</button></header>
        <div className="studio-fields">
          {field("title", "Project title", values, setField)}{field("slug", "URL slug", values, setField)}
          {field("category", "Category", values, setField)}
          <div className="studio-field">Description<RichTextEditor compact teamResource={teamMode ? "projects" : undefined} value={display(values.description)} onChange={v => setField("description", v)} /></div>
          {field("tags", "Tags (comma separated)", values, (_k, v) => setField("tags", v.split(",").map(s => s.trimStart())))}
          {([["client", "Client"], ["duration", "Duration"], ["industry", "Industry"], ["year", "Year"], ["tools", "Tools"], ["behanceUrl", "Behance URL"], ["liveUrl", "Live preview URL"], ["headingFont", "Heading font"], ["bodyFont", "Body font"]] as const).map(([key, label]) =>
            <div key={key}>{field(key, label, overview, (k, v) => setOverview({ [k]: v }))}</div>)}
          <ProjectImageUpload label="Project card cover" src={display(values.image)} spec={projectCoverSpec} onChange={v => setField("image", v)} onUpload={uploadCover} />
          {field("imageAlt", "Cover alt text", values, setField)}
          <ProjectImageUpload label="Overview artwork" src={display(overview.heroImage)} spec={projectHeroSpec} onChange={v => setOverview({ heroImage: v })} onUpload={uploadCover} />
          {field("heroImageAlt", "Artwork alt text", overview, (k, v) => setOverview({ [k]: v }))}
        </div>
      </section>}
      {panel === "styles" && <section className="studio-panel"><header><h3>Canvas styles</h3><button type="button" onClick={() => setPanel(null)}>Close</button></header>
        <label className="studio-field">Block spacing · {spacing}px<input type="range" min="0" max="64" step="4" value={spacing} onChange={e => { const n = Number(e.target.value); setSpacing(n); setOverview({ studioSpacing: n }); }} /></label>
        <p>Artwork keeps its original proportions. Public content is limited to 1280px.</p>
      </section>}
      {panel === "sections" && <section className="studio-panel"><header><h3>Add section template</h3><button type="button" onClick={() => setPanel(null)}>Close</button></header>
        <div className="studio-section-picker">{projectSectionSpecs.map(s => <button type="button" key={s.id}
          disabled={blocks.some(b => b.type === "section" && b.sectionId === s.id)} onClick={() => add("section", s.id)}>{s.label}</button>)}</div>
      </section>}
      {!blocks.length && !panel && <div className="studio-empty"><h3>Start building your project</h3><p>Add artwork, text, a grid or a video to the canvas.</p>
        <div className="studio-tiles">{choices.map(tile)}</div><button type="button" className="studio-template-link" onClick={() => setPanel("sections")}>Browse section templates</button>
      </div>}
      {blocks.map((block, index) => <article className="studio-block" key={block.id}
        onDragOver={e => { if (dragId) e.preventDefault(); }} onDrop={e => { e.preventDefault(); if (dragId) move(dragId, index); setDragId(""); }}>
        <header><span draggable onDragStart={() => setDragId(block.id)} onDragEnd={() => setDragId("")} className="studio-handle" title="Drag to reorder"><GripVertical size={18} /></span>
          <button type="button" className="studio-block-title" onClick={() => setSelected(selected === block.id ? "" : block.id)}>
            {index + 1}. {block.type === "section" ? projectSectionSpecs.find(s => s.id === block.sectionId)?.label || "Section" : choices.find(c => c.type === block.type)?.label}
          </button>
          <button type="button" title="Move up" disabled={index === 0} onClick={() => move(block.id, index - 1)}><ArrowUp size={16} /></button>
          <button type="button" title="Move down" disabled={index === blocks.length - 1} onClick={() => move(block.id, index + 1)}><ArrowDown size={16} /></button>
          {block.type !== "section" && <button type="button" title="Duplicate" onClick={() => { if (blocks.length >= 100) return; const copy = { ...block, id: makeId() }; const next = [...blocks]; next.splice(index + 1, 0, copy); update(next); setSelected(copy.id); }}><Copy size={16} /></button>}
          <button type="button" title="Remove block" onClick={() => { update(blocks.filter(b => b.id !== block.id)); if (selected === block.id) setSelected(""); }}><Trash2 size={16} /></button>
        </header>
        {selected !== block.id && (block.type === "image" || block.type === "grid") && block.images?.some(image => image.src) &&
          <button type="button" className="studio-block-preview" aria-label="Edit artwork" onClick={() => setSelected(block.id)}>
            {block.images.filter(image => image.src).map((image, i) => <img key={i} src={image.src} alt={image.alt || "Artwork preview"} />)}
          </button>}
        {selected !== block.id && block.type === "text" && block.heading && <p className="studio-block-summary">{block.heading}</p>}
        {selected === block.id && <div className="studio-block-body">
          {(block.type === "image" || block.type === "grid") && <>
            {(block.images || []).map((image, i) => <div className="studio-image-field" key={i}>
              {image.src && <img src={image.src} alt={image.alt || "Artwork preview"} />}
              <label className="studio-drop" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void imageFile(block, i, e.dataTransfer.files[0]); }}>
                <Upload size={17} />{uploading === block.id + i ? "Uploading…" : image.src ? "Replace image" : "Choose or drop image"}
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={Boolean(uploading)} onChange={e => { const file = e.currentTarget.files?.[0]; e.currentTarget.value = ""; void imageFile(block, i, file); }} />
              </label><small>JPEG, PNG or WebP · up to 10 MB · original ratio</small>
              <label className="studio-field">Alt text<input value={image.alt} onChange={e => patch(block.id, { images: block.images?.map((im, n) => n === i ? { ...im, alt: e.target.value } : im) })} /></label>
            </div>)}
            {block.type === "grid" && block.images?.length === 2 && <button type="button" onClick={() => patch(block.id, { images: [...(block.images || []), { src: "", alt: "" }] })}>Add third image</button>}
          </>}
          {block.type === "text" && <><label className="studio-field">Heading<input value={block.heading || ""} onChange={e => patch(block.id, { heading: e.target.value })} /></label>
            <RichTextEditor compact teamResource={teamMode ? "projects" : undefined} value={block.body || ""} onChange={body => patch(block.id, { body })} /></>}
          {block.type === "video" && <><label className="studio-field">Video title<input value={block.heading || ""} onChange={e => patch(block.id, { heading: e.target.value })} /></label>
            <label className="studio-field">YouTube or Vimeo URL<input value={block.url || ""} onChange={e => patch(block.id, { url: e.target.value })} /></label>
            {block.url && !studioVideoEmbed(block.url) && <small>Enter a supported HTTPS video link.</small>}</>}
          {block.type === "section" && block.sectionId && <ProjectSectionsEditor teamMode={teamMode} selectedSection={block.sectionId} sections={sections} blocks={[]}
            onChange={next => setOverview({ sections: next })} imageUpload={(src, _guidance, onChange, _removed, spec) =>
              <ProjectImageUpload label={spec.label} src={src} spec={spec} onChange={onChange} onUpload={uploadCover} />} />}
        </div>}
      </article>)}
      {uploadError && <p role="alert" className="tw-error">{uploadError}</p>}
    </div>
    <aside className="studio-sidebar">
      <section><h4>Add content</h4><div className="studio-tile-grid">{choices.map(tile)}
        <button type="button" onClick={() => setPanel("sections")}><Layers size={20} /><span>Section</span></button></div></section>
      <section><h4>Edit project</h4><div className="studio-tile-grid">
        <button type="button" onClick={() => setPanel("styles")}><Layers size={20} /><span>Styles</span></button>
        <button type="button" onClick={() => setPanel("settings")}><Settings size={20} /><span>Settings</span></button>
      </div></section>
    </aside>
  </div>;
}
