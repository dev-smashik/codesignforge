"use client";

import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { projectSectionSpecs, resolveProjectSections, sectionImageGuidance, sectionImageSpec, type ProjectImageSpec, type ProjectSection } from "@/lib/project-sections";
import { RichTextEditor } from "@/components/admin/rich-text-editor";

export function ProjectSectionsEditor({ sections, blocks, onChange, imageUpload, onImageChange, teamMode = false }: {
  sections?: ProjectSection[];
  blocks: { image: string; imageAlt: string }[];
  onChange: (sections: ProjectSection[]) => void;
  onImageChange?: (sectionId: string, slot: number, src: string) => void;
  imageUpload: (src: string, guidance: string, uploaded: (src: string) => void, removed: (src: string, deleted: boolean) => void, spec: ProjectImageSpec & { label: string }) => ReactNode;
  teamMode?: boolean;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const resolved = resolveProjectSections(sections, blocks);
  const update = (index: number, patch: Partial<ProjectSection>) => onChange(resolved.map((section, i) => i === index ? { ...section, ...patch } : section));
  const input = "mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground";
  return <div className="space-y-4">
    <div><h5 className="text-base font-semibold">Project Overview sections</h5><p className="mt-1 text-xs text-muted-foreground">Sections follow the public page order. {teamMode ? "Submit your edits for approval." : "Edit content, upload images and save the project to publish."}</p></div>
    {resolved.map((section, index) => {
      const spec = projectSectionSpecs[index];
      const isOpen = expanded === section.id;
      const imageSizes = section.images.reduce<{ size: string; slots: number[] }[]>((groups, _, slot) => {
        const frame = sectionImageSpec(section.id, slot);
        const size = `${frame.width.toLocaleString("en-US")} × ${frame.height.toLocaleString("en-US")} px`;
        const group = groups.find(item => item.size === size);
        if (group) group.slots.push(slot + 1);
        else groups.push({ size, slots: [slot + 1] });
        return groups;
      }, []);
      const setImage = (slot: number, patch: Partial<{ src: string; alt: string }>) => {
        if (patch.src !== undefined && onImageChange) { onImageChange(section.id, slot, patch.src); return; }
        update(index, { images: section.images.map((image, i) => i === slot ? { ...image, ...patch } : image) });
      };
      const setCard = (slot: number, patch: Partial<{ heading: string; body: string; bullets: string[] }>) => update(index, { cards: section.cards.map((card, i) => i === slot ? { ...card, ...patch } : card) });
      return <section key={section.id} className="rounded-lg border border-border bg-background">
        <button type="button" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : section.id)} className="flex w-full items-center justify-between gap-3 p-3 text-left md:px-4">
          <span className="text-sm font-semibold">{String(index + 1).padStart(2, "0")} · {spec.label}</span>
          <span className="flex items-center gap-3">{teamMode && section.enabled && section.images.length > 0 && <small className="ws-section-progress">{section.images.filter(image => image.src).length}/{section.images.length} images</small>}<span aria-hidden="true">{isOpen ? "−" : "+"}</span></span>
        </button>
        {isOpen && <div className="space-y-4 border-t border-border p-4">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={section.enabled} onChange={(e) => update(index, { enabled: e.target.checked })} /> Show section on page</label>
          {section.enabled && <>
            {section.id !== 'closing' && <label className="block text-sm font-medium">Section heading<input className={input} value={section.heading} onChange={(e) => update(index, { heading: e.target.value })} placeholder={spec.label} /></label>}
            {!['closing'].includes(section.id) && <div><p className="mb-2 text-sm font-medium">{section.id === 'testimonial' ? 'Quote' : 'Section description'}</p><RichTextEditor teamResource={teamMode ? "projects" : undefined} value={section.body} onChange={(body) => update(index, { body })} /></div>}
            {section.id === 'testimonial' && <label className="block text-sm font-medium">Name and role<input className={input} value={section.attribution} onChange={(e) => update(index, { attribution: e.target.value })} /></label>}
            {section.cards.map((card, slot) => <div key={slot} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md border border-border p-3">
              <div className="min-w-0 space-y-3">
              <h6 className="text-sm font-semibold">{section.id === 'process' ? 'Step' : section.id === 'research' || section.id === 'outcome' ? 'Finding' : 'Card'} {slot + 1}</h6>
              <label className="block text-sm">Heading<input className={input} value={card.heading} onChange={(e) => setCard(slot, { heading: e.target.value })} /></label>
              <label className="block text-sm">Description<textarea className={input} rows={3} value={card.body} onChange={(e) => setCard(slot, { body: e.target.value })} /></label>
              {section.id === 'process' && <label className="block text-sm">Bullets, one per line<textarea className={input} rows={3} value={card.bullets.join("\n")} onChange={(e) => setCard(slot, { bullets: e.target.value.split("\n") })} /></label>}
              </div><button type="button" className="rounded-md border border-destructive/30 p-2 text-destructive hover:bg-destructive/10" aria-label={`Delete card ${slot + 1}`} onClick={() => update(index, { cards: section.cards.filter((_, i) => i !== slot) })}><Trash2 size={16} /></button>
            </div>)}
            {spec.cards > 0 && <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => update(index, { cards: [...section.cards, { heading: "", body: "", bullets: [] }] })}>Add card</button>}
            {teamMode && imageSizes.length > 0 && <div className="ws-section-image-sizes"><strong>Recommended image sizes</strong>
              {imageSizes.map(({ size, slots }) => <small key={size}>Image{slots.length > 1 ? "s" : ""} {slots.join(", ")} · {size}</small>)}
            </div>}
            {section.images.map((image, slot) => <div key={slot} className="space-y-2 rounded-md border border-border p-3">
              {!teamMode && <h6 className="text-sm font-semibold">Image {slot + 1}</h6>}
              {imageUpload(image.src, sectionImageGuidance(section.id, slot), (src) => setImage(slot, { src }), (_src, deleted) => { if (deleted) { /* deletion is reflected in the field */ } setImage(slot, { src: "" }); }, { ...sectionImageSpec(section.id, slot), label: `${spec.label} · Image ${slot + 1}` })}
              <label className="block text-sm">Image alt text<input className={input} value={image.alt} onChange={(e) => setImage(slot, { alt: e.target.value })} /></label>
            </div>)}
          </>}
        </div>}
      </section>;
    })}
  </div>;
}
