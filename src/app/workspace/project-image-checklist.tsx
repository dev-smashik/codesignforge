import { projectSectionSpecs, type ProjectSection } from "@/lib/project-sections";

export function ProjectImageChecklist({ sections, cover, hero }: { sections: ProjectSection[]; cover: string; hero: string }) {
  const rows = [
    { label: "Project card cover", images: [{ src: cover }], enabled: true },
    { label: "Project overview artwork", images: [{ src: hero }], enabled: true },
    ...sections.filter(section => section.images.length > 0).map(section => ({
      label: projectSectionSpecs.find(spec => spec.id === section.id)?.label || section.id,
      enabled: section.enabled,
      images: section.images.map(image => ({ src: image.src }))
    }))
  ];
  const active = rows.filter(row => row.enabled);
  const total = active.reduce((count, row) => count + row.images.length, 0);
  const filled = active.reduce((count, row) => count + row.images.filter(image => image.src).length, 0);
  return <details className="ws-image-checklist">
    <summary>Project image checklist · {filled} of {total} added</summary>
    <p>Only enabled sections count toward progress. Add images inside each section.</p>
    <ul>{active.map(row => <li key={row.label}>
      <strong>{row.label}</strong> <small>{row.images.filter(image => image.src).length}/{row.images.length} added</small>
    </li>)}</ul>
  </details>;
}
