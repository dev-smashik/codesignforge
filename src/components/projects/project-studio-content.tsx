import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { studioVideoEmbed, type StudioBlock } from "@/lib/project-studio";
import type { ProjectSection } from "@/lib/project-sections";
import { ProjectSectionContent } from "./project-section-content";

export function ProjectStudioContent({ blocks, sections, details, spacing = 16 }: { blocks: StudioBlock[]; sections: ProjectSection[]; details: string[][]; spacing?: number }) {
  return <div className="project-studio-story" style={{ "--studio-spacing": `${Math.min(64, Math.max(0, spacing))}px` } as React.CSSProperties}>{blocks.map(block => {
    if (block.type === "section") return block.sectionId ? <ProjectSectionContent key={block.id} sections={sections} details={details} sectionId={block.sectionId} /> : null;
    if (block.type === "text") return <section className="project-studio-story-text" key={block.id}>
      {block.heading && <h2>{block.heading}</h2>}
      <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(block.body || "") }} />
    </section>;
    if (block.type === "video") {
      const embed = studioVideoEmbed(block.url || "");
      return embed && <div className="project-studio-story-video" key={block.id}><iframe src={embed} title={block.heading || "Project video"} loading="lazy" allowFullScreen /></div>;
    }
    return <div key={block.id} className={`project-studio-story-images ${block.type === "grid" ? "project-studio-story-grid" : ""}`}>
      {(block.images || []).filter(image => image.src).map((image, i) => <figure key={i}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.alt} loading="lazy" decoding="async" />
      </figure>)}
    </div>;
  })}</div>;
}
