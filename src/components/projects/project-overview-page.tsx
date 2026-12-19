"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { Accordion as HomeFaqAccordion, TestimonialsSection } from "@/components/home/home-page";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";
import { googleFontsStylesheet, projectOverviewHref, resolveProjectOverview, type OverviewProject } from "@/lib/project-overview";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

type Project = SiteContent["projectsPage"]["items"][number] & OverviewProject;

const TOOL_BADGES: Record<string, { label: string; bg: string; color: string }> = {
  figma: { label: "F", bg: "#f24e1e", color: "#fff" },
  figjam: { label: "FJ", bg: "#9747ff", color: "#fff" },
  illustrator: { label: "Ai", bg: "#330000", color: "#ff9a00" },
  photoshop: { label: "Ps", bg: "#001e36", color: "#31a8ff" },
  framer: { label: "F", bg: "#0055ff", color: "#fff" },
  adobe: { label: "A", bg: "#ff0000", color: "#fff" },
  sketch: { label: "S", bg: "#fdb300", color: "#0b0b0b" },
  xd: { label: "Xd", bg: "#470137", color: "#ff61f6" },
  webflow: { label: "W", bg: "#146ef5", color: "#fff" },
  blender: { label: "B", bg: "#ea7600", color: "#fff" },
};

function toolBadge(name: string) {
  return TOOL_BADGES[name.trim().toLowerCase()] ?? { label: name.trim().slice(0, 2).toUpperCase(), bg: "#ffffff1f", color: "#fff" };
}

function DetailHero({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const category = project.tags?.length ? project.tags.join(" · ") : project.category;
  const behanceUrl = /^https:\/\//i.test(overview.behanceUrl) ? overview.behanceUrl : "";
  const toolNames = overview.tools.split(",").map((tool) => tool.trim()).filter(Boolean);
  const meta = [
    ["Project", overview.client],
    ["Duration", overview.duration],
    ["Categories", category],
    ["Industry", overview.industry],
  ] as const;

  return <section className="project-overview-hero" aria-labelledby="project-overview-title">
    <div className="project-overview-hero-glass" aria-hidden="true" />
    <div className="project-overview-hero-content">
      <div className="project-overview-heading-row">
        <h1 id="project-overview-title">{project.title}</h1>
        <div className="project-overview-intro">
          <div className="project-overview-lede" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
          {behanceUrl && <a className="project-overview-behance" href={behanceUrl} target="_blank" rel="noreferrer" aria-label="View on Behance">Be</a>}
        </div>
      </div>
      <dl className="project-overview-meta">
        {meta.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div>
          <dt>Tools</dt>
          <dd>
            {toolNames.length ? (
              <ul className="project-overview-tools">
                {toolNames.map((tool) => {
                  const badge = toolBadge(tool);
                  return <li key={tool} title={tool} style={{ background: badge.bg, color: badge.color }}>{badge.label}</li>;
                })}
              </ul>
            ) : "—"}
          </dd>
        </div>
      </dl>
    </div>
  </section>;
}

function OverviewArtwork({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const image = overview.heroImage || project.image;
  if (!image) return null;
  return <section className="project-overview-feature" aria-label="Featured project interface">
    <Image src={image} alt={overview.heroImageAlt || project.imageAlt || project.title} width={1280} height={880} priority sizes="(max-width: 760px) calc(100vw - 32px), min(1280px, calc(100vw - 48px))" unoptimized={image.startsWith("/api/")} />
  </section>;
}

function ProjectStoryPanels({ project }: { project: Project }) {
  const blocks = resolveProjectOverview(project.overview).blocks;
  if (!blocks.length) return null;
  return <div className="project-overview-panels">
    {blocks.map((block) => <figure className={`project-overview-panel project-overview-panel--${block.layout}`} key={block.id}>
      {(block.layout === "text-image" || block.layout === "text") && <div className="project-overview-panel-copy">{block.heading && <h2>{block.heading}</h2>}<div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(block.body) }} /></div>}
      {block.image && <Image src={block.image} alt={block.imageAlt || block.heading || project.title} width={1280} height={900} sizes="(max-width: 760px) calc(100vw - 32px), min(1280px, calc(100vw - 48px))" unoptimized={block.image.startsWith("/api/")} />}
      {block.layout === "image-text" && <div className="project-overview-panel-copy">{block.heading && <h2>{block.heading}</h2>}<div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(block.body) }} /></div>}
      {block.layout === "image" && (block.heading || block.body) && <figcaption className="project-overview-panel-copy">{block.heading && <h2>{block.heading}</h2>}{block.body && <div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(block.body) }} />}</figcaption>}
    </figure>)}
  </div>;
}

function RelatedProjects({ current, items }: { current: Project; items: Project[] }) {
  const related = items.filter((project) => project.id !== current.id).slice(0, 2);
  if (!related.length) return null;

  return <section className="project-overview-related" aria-labelledby="related-projects-title">
    <div className="project-overview-related-inner">
      <header><h2 id="related-projects-title">Related Projects</h2><Link href="/projects" className="project-overview-related-action">Show More <span aria-hidden="true">→</span></Link></header>
      <div className="project-overview-related-grid">
        {related.map((project) => <article className="project-overview-related-card" key={project.id}>
          <Link className="project-overview-related-image" href={projectOverviewHref(project)} aria-label={`View ${project.title} project overview`}>
            {project.image ? <Image src={project.image} alt={project.imageAlt || project.title} fill sizes="(max-width: 760px) 88vw, 42vw" /> : <span aria-hidden="true" />}
          </Link>
          <h3><Link href={projectOverviewHref(project)}>{project.title}</Link></h3>
          <div className="project-overview-related-description" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
          <span className="project-overview-related-tag">{project.category}</span>
        </article>)}
      </div>
    </div>
  </section>;
}

function ProjectOverviewContent({ project, content }: { project: Project; content: SiteContent }) {
  const overview = resolveProjectOverview(project.overview);
  return <div className="project-overview-shell">
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
    <link rel="stylesheet" href={googleFontsStylesheet(overview.headingFont, overview.bodyFont)} />
    <HomeNavbar page="service-detail" />
    <main className="project-overview-page" style={{ "--project-heading-font": `"${overview.headingFont}"`, "--project-body-font": `"${overview.bodyFont}"` } as CSSProperties}>
      <DetailHero project={project} />
      <OverviewArtwork project={project} />
      <ProjectStoryPanels project={project} />
      <RelatedProjects current={project} items={content.projectsPage.items} />
      <TestimonialsSection />
      <ImmersiveMotionCTA />
      <section className="faq-section project-overview-faq" id="faq"><div className="faq-wrap"><h2>{content.faq.heading}</h2><HomeFaqAccordion /></div></section>
      <ServiceContact />
    </main>
    <ServiceFooter />
  </div>;
}

export function ProjectOverviewPage({ content, project }: { content: SiteContent; project: Project }) {
  return <SiteContentProvider content={content}><ProjectOverviewContent content={content} project={project} /></SiteContentProvider>;
}
