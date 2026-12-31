"use client";

import { projectSectionSpecs, resolveProjectSections, sectionImageSpec, type ProjectSection, type SectionImage } from "@/lib/project-sections";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

function SectionMedia({ image, label }: { image?: SectionImage; label: string }) {
  if (!image?.src || !/^(\/(?![\/\\])|https:\/\/)/i.test(image.src)) return <div className="project-section-image-empty" aria-hidden="true" />;
  // Uploaded images can use the application media route or an HTTPS URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={image.src} alt={image.alt || label} loading="lazy" className="project-section-image" />;
}

export function ProjectSectionContent({ sections, details, sectionId }: { sections: ProjectSection[]; details: string[][]; sectionId?: string }) {
  const resolved = resolveProjectSections(sections);
  return <div className="project-section-content">
    {resolved.map((section, index) => {
      const spec = projectSectionSpecs[index];
      if (sectionId && section.id !== sectionId) return null;
      if (!section.enabled) return null;
      const images = section.images.map((image, slot) => {
        const frame = sectionImageSpec(section.id, slot);
        return <figure className="project-section-media" key={slot} style={{ aspectRatio: `${frame.width} / ${frame.height}` }}><SectionMedia image={image} label={`${spec.label} image ${slot + 1}`} /></figure>;
      });
      const cards = section.cards.filter((card) => card.heading || card.body || card.bullets.some(Boolean));
      const copy = <div className="project-section-copy">
        <p className="project-overview-eyebrow"><span aria-hidden="true" />{spec.label}</p>
        <div>{section.heading && <h2>{section.heading}</h2>}{section.body && <div className="project-section-body" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(section.body) }} />}</div>
      </div>;
      const cardList = cards.length > 0 && <div className={`project-section-cards project-section-cards--${section.id}`}>
        {cards.map((card, slot) => <article key={slot}>
          {(section.id === "process" || section.id === "problems" || section.id === "solutions") && <span className="project-section-number">{String(slot + 1).padStart(2, "0")}</span>}
          {card.heading && <h3>{card.heading}</h3>}{card.body && <p>{card.body}</p>}
          {card.bullets.some(Boolean) && <ul>{card.bullets.filter(Boolean).map((bullet, i) => <li key={i}>{bullet}</li>)}</ul>}
        </article>)}
      </div>;
      if (section.id === "testimonial") return <section key={section.id} className="project-section-layout project-section-layout--testimonial">
        <blockquote className="project-section-quote">{images[0]}<div>
          <p className="project-overview-eyebrow"><span aria-hidden="true" />{spec.label}</p>
          {section.heading && <h2>{section.heading}</h2>}
          <div className="project-section-quote-text" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(section.body) }} />
          {section.attribution && <footer>{section.attribution}</footer>}
        </div></blockquote>
      </section>;
      return <section key={section.id} className={`project-section-layout project-section-layout--${section.id}`}>
        {section.id === "closing" ? <div className="project-section-gallery">{images}</div> : <>
          {copy}
          {section.id === "overview" && <dl className="project-overview-story-meta">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>}
          {section.id === "research" ? <>
            <div className="project-section-research-findings">{cardList}{images[0]}</div>
            <div className="project-section-gallery project-section-gallery--research">{images.slice(1)}</div>
          </> : <>{cardList}{images.length > 0 && <div className="project-section-gallery" id={section.id === "solutions" ? "sellora-demo-gallery" : undefined}>{images}</div>}</>}
          {section.id === "testimonial" && section.attribution && <p className="project-section-attribution">{section.attribution}</p>}
        </>}
      </section>;
    })}
  </div>;
}
