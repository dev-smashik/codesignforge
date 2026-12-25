"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { Accordion as HomeFaqAccordion, TestimonialsSection } from "@/components/home/home-page";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";
import { googleFontsStylesheet, projectOverviewHref, resolveProjectOverview, toolIconFor, type OverviewProject } from "@/lib/project-overview";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

type Project = SiteContent["projectsPage"]["items"][number] & OverviewProject;

function DetailHero({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const category = project.tags?.length ? project.tags.join(" · ") : project.category;
  const behanceUrl = /^https:\/\//i.test(overview.behanceUrl) ? overview.behanceUrl : "";
  const liveUrl = /^https:\/\//i.test(overview.liveUrl) ? overview.liveUrl : "";
  const toolNames = overview.tools.split(",").map((tool) => tool.trim()).filter(Boolean);
  const meta = [
    ["Client", overview.client],
    ["Duration", overview.duration],
  ] as const;

  return <section className="project-overview-hero" aria-labelledby="project-overview-title">
    <div className="project-overview-hero-glass" aria-hidden="true" />
    <div className="project-overview-hero-content">
      <div className="project-overview-heading-row">
        <h1 id="project-overview-title">{project.title}</h1>
        <div className="project-overview-intro">
          <div className="project-overview-lede" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
          <div className="project-overview-actions">
            {behanceUrl && <a className="project-overview-action project-overview-action--primary" href={behanceUrl} target="_blank" rel="noreferrer">Behance Preview <span aria-hidden="true">↗</span></a>}
            {liveUrl && <a className="project-overview-action project-overview-action--secondary" href={liveUrl} target="_blank" rel="noreferrer">Live Preview <span aria-hidden="true">◉</span></a>}
          </div>
        </div>
      </div>
      <dl className="project-overview-meta">
        {meta.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        <div><dt>Categories</dt><dd>{category}</dd></div>
        <div>
          <dt>Tools</dt>
          <dd>
            {toolNames.length ? (
              <ul className="project-overview-tools">
                {toolNames.map((tool) => {
                  const badge = toolIconFor(tool, overview.toolIcons);
                  return <li key={tool} title={tool} style={{ background: badge.bg, color: badge.color }}>
                    {badge.image
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={badge.image} alt={tool} loading="lazy" />
                      : badge.label}
                  </li>;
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

function ProjectStoryIntro({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const details = [
    ["Industry", overview.industry],
    ["Services", project.tags?.length ? project.tags.join(" · ") : project.category],
    ["Duration", overview.duration],
    ["Year", "2026"],
  ];

  return <section className="project-overview-story-intro" aria-labelledby="project-story-title">
    <div className="project-overview-story-intro-inner">
      <p className="project-overview-eyebrow"><span aria-hidden="true" />Project Overview</p>
      <div className="project-overview-story-copy">
        <h2 id="project-story-title">{project.title}</h2>
        <div className="project-overview-story-description" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
        <dl className="project-overview-story-meta">
          {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
        </dl>
      </div>
    </div>
  </section>;
}

function ProjectProblemSection({ project }: { project: Project }) {
  const copy = [
    ["Fragmented workflows", "Important information and actions are spread across too many places."],
    ["Slow everyday tasks", "People spend extra time completing work that should feel straightforward."],
    ["Low visibility", "Teams need a clearer picture of status, activity, and next steps."],
  ];

  return <section className="project-overview-card-section project-overview-problems" aria-labelledby="project-problems-title">
    <div className="project-overview-card-section-inner">
      <header className="project-overview-section-heading">
        <p className="project-overview-eyebrow"><span aria-hidden="true" />Problems</p>
        <div><h2 id="project-problems-title">What needed to work better</h2><div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} /></div>
      </header>
      <div className="project-overview-challenge-grid">
        {copy.map(([heading, body], index) => <article className="project-overview-challenge-card" key={heading}>
          <span className="project-overview-challenge-label">Problem {index + 1}</span>
          <div><h3>{heading}</h3><p>{body}</p></div>
        </article>)}
      </div>
    </div>
  </section>;
}

function ProjectSolutionSection({ project }: { project: Project }) {
  const copy = [
    ["One clear experience", "Bring the most important information into a connected, easy-to-understand interface."],
    ["Simpler task flows", "Make key actions easier to find and complete with fewer unnecessary steps."],
    ["Useful feedback", "Give people timely status and context so they can move forward with confidence."],
  ];

  return <section className="project-overview-card-section project-overview-solutions" aria-labelledby="project-solutions-title">
    <div className="project-overview-card-section-inner">
      <header className="project-overview-section-heading">
        <p className="project-overview-eyebrow"><span aria-hidden="true" />Solutions</p>
        <div><h2 id="project-solutions-title">A clearer way forward</h2><div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} /></div>
      </header>
      <div className="project-overview-solution-grid">
        {copy.map(([heading, body], index) => <article className={`project-overview-solution-card project-overview-solution-card--${index + 1}`} key={heading}>
          <span className="project-overview-solution-label">Solution {index + 1}</span>
          <div><h3>{heading}</h3><p>{body}</p></div>
        </article>)}
      </div>
    </div>
  </section>;
}

function ProjectProcessSection({ project }: { project: Project }) {
  const steps = [
    ["Research & discovery", "Understand the people, goals, and constraints shaping the work."],
    ["Information architecture", "Organize content and journeys into a clear structure."],
    ["Visual & interaction design", "Turn the structure into a useful and consistent interface."],
    ["Delivery & refinement", "Prepare the design for implementation and improve it with feedback."],
  ];

  return <section className="project-overview-process" aria-labelledby="project-process-title">
    <div className="project-overview-process-inner">
      <header>
        <p className="project-overview-eyebrow"><span aria-hidden="true" />Process</p>
        <h2 id="project-process-title">A user-centered design process</h2>
        <div dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
      </header>
      <ol className="project-overview-process-steps">
        {steps.map(([heading, body], index) => <li key={heading}>
          <span className="project-overview-process-number">{String(index + 1).padStart(2, "0")}</span>
          <div><h3>{heading}</h3><p>{body}</p></div>
        </li>)}
      </ol>
    </div>
  </section>;
}

function ProjectStoryPanels({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const blocks = overview.blocks;
  const fallback = overview.heroImage || project.image || "/assets/project-overview/feature-preview.png";
  const imageAt = (index: number) => blocks[index]?.image || fallback;
  const altAt = (index: number) => blocks[index]?.imageAlt || blocks[index]?.heading || project.title;
  const media = (index: number, paired = false) => <figure className={`project-overview-panel project-overview-panel--image${paired ? " project-overview-panel--paired" : ""}`} key={`story-image-${index}`}>
    <Image src={imageAt(index)} alt={altAt(index)} width={1280} height={900} sizes={paired ? "(max-width: 760px) calc(100vw - 32px), min(632px, calc(50vw - 24px))" : "(max-width: 760px) calc(100vw - 32px), min(1280px, calc(100vw - 48px))"} unoptimized={imageAt(index).startsWith("/api/")} />
  </figure>;
  return <div className="project-overview-panels">
    {media(0)}
    <ProjectProblemSection project={project} />
    <div className="project-overview-image-pair">{media(1, true)}{media(2, true)}</div>
    <ProjectSolutionSection project={project} />
    <div className="project-overview-media-group">{media(3)}<div className="project-overview-image-pair">{media(4, true)}{media(5, true)}</div></div>
    <ProjectProcessSection project={project} />
    <section className="project-overview-research" aria-labelledby="project-research-title">
      <div><p className="project-overview-eyebrow"><span aria-hidden="true" />Research</p><h2 id="project-research-title">Designed around real needs</h2><p>Research helped shape the priorities, content, and experience behind the final product.</p></div>
      {media(6)}
    </section>
    <div className="project-overview-image-pair">{media(7, true)}{media(8, true)}</div>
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
      <ProjectStoryIntro project={project} />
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
