import { resolveProjectSections, type ProjectSection } from "./project-sections";
import type { StudioBlock } from "./project-studio";

/** Build an editable Studio document without changing the source record. */
export function prepareProjectStudio(overview: Record<string, unknown>) {
  if (Array.isArray(overview.studioBlocks)) return overview;
  const legacy = Array.isArray(overview.blocks) ? overview.blocks as { image?: string; imageAlt?: string; heading?: string; body?: string; layout?: string }[] : [];
  const hasSections = Array.isArray(overview.sections);
  const sections = resolveProjectSections(
    Array.isArray(overview.sections) ? overview.sections as ProjectSection[] : undefined,
    legacy.map(block => ({ image: block.image || "", imageAlt: block.imageAlt || "" })),
  ).map(section => ({
    ...section,
    enabled: Array.isArray(overview.sections) || legacy.length ? section.enabled : section.id === "overview",
  }));
  const studioBlocks: StudioBlock[] = hasSections ? sections.filter(section => section.enabled).map(section => ({
    id: `section-${section.id}`, type: "section", sectionId: section.id,
  })) : legacy.flatMap((block, index) => {
    const text: StudioBlock[] = block.heading || block.body ? [{ id: `legacy-text-${index}`, type: "text", heading: block.heading, body: block.body }] : [];
    const image: StudioBlock[] = block.image ? [{ id: `legacy-image-${index}`, type: "image", images: [{ src: block.image, alt: block.imageAlt || "" }] }] : [];
    return block.layout === "image-text" ? [...image, ...text] : [...text, ...image];
  });
  if (!hasSections && !studioBlocks.length) studioBlocks.push({ id: "section-overview", type: "section", sectionId: "overview" });
  return { ...overview, sections, studioBlocks };
}
