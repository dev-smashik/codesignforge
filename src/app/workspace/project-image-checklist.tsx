import { projectCoverSpec, projectHeroSpec, projectSectionSpecs, sectionImageSpec, type ProjectSection } from "@/lib/project-sections";

export function ProjectImageChecklist({ sections, cover, hero }: { sections: ProjectSection[]; cover: string; hero: string }) {
  const rows = [
    { label: "Project card cover", images: [{ src: cover, spec: projectCoverSpec }], enabled: true },
    { label: "Project overview artwork", images: [{ src: hero, spec: projectHeroSpec }], enabled: true },
    ...sections.filter(section => section.images.length > 0).map(section => ({
      label: projectSectionSpecs.find(spec => spec.id === section.id)?.label || section.id,
      enabled: section.enabled,
      images: section.images.map((image, index) => ({ src: image.src, spec: sectionImageSpec(section.id, index) }))
    }))
  ];
  const active = rows.filter(row => row.enabled);
  const total = active.reduce((count, row) => count + row.images.length, 0);
  const filled = active.reduce((count, row) => count + row.images.filter(image => image.src).length, 0);
  return <details className="ws-image-checklist">
    <summary>Project image checklist · {filled} of {total} added</summary>
    <p>Counts include the card cover, overview artwork and enabled sections. Disabled sections are optional.</p>
    <ul>{rows.map(row => <li key={row.label}>
      <strong>{row.label}</strong> <small>{row.enabled ? `${row.images.filter(image => image.src).length}/${row.images.length} added` : "Section disabled"}</small>
      <ul>{row.images.map(({ src, spec }, index) => <li key={index}>
        Image {index + 1} · {spec.width.toLocaleString("en-US")} × {spec.height.toLocaleString("en-US")} px · {src ? "Added" : "Missing"}
      </li>)}</ul>
    </li>)}</ul>
  </details>;
}
