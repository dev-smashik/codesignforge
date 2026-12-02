"use client";

import Image from "next/image";
import Link from "next/link";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { Accordion as HomeFaqAccordion, TestimonialsSection } from "@/components/home/home-page";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

type Project = SiteContent["projectsPage"]["items"][number];

const overviewPanels = [
  { src: "/assets/project-overview/project-overview.png", alt: "Project overview and product interface presentation", width: 1280, height: 1018 },
  { src: "/assets/project-overview/problem-solution.png", alt: "Project problems and the solutions designed to address them", width: 1281, height: 1840 },
  { src: "/assets/project-overview/persona.png", alt: "Target user persona and customer goals", width: 1280, height: 771 },
  { src: "/assets/project-overview/design-process.png", alt: "The project design process and its stages", width: 1280, height: 1008 },
  { src: "/assets/project-overview/timeline.png", alt: "Project timeline and delivery milestones", width: 1280, height: 915 },
  { src: "/assets/project-overview/typography-colors.png", alt: "Project color palette and typography system", width: 1280, height: 876 },
  { src: "/assets/project-overview/website-view.png", alt: "Responsive website interface and product screens", width: 1280, height: 2439 },
  { src: "/assets/project-overview/thanks.png", alt: "Thanks for watching project presentation", width: 1280, height: 618 },
];

function DetailHero({ project }: { project: Project }) {
  const category = project.tags?.length ? project.tags.join(" · ") : project.category;
  const industry = /saas/i.test(`${project.title} ${project.category}`) ? "SaaS (Software as a Service)" : `${project.category} / Digital Product`;
  const meta = [
    ["Project", "Codesign Forge R&D Project"],
    ["Duration", "12 weeks"],
    ["Categories", category],
    ["Industry", industry],
    ["Tools", "Figma · FigJam · Illustrator · Photoshop"],
  ];

  return <section className="project-overview-hero" aria-labelledby="project-overview-title">
    <div className="project-overview-hero-glass" aria-hidden="true" />
    <div className="project-overview-hero-content">
      <div className="project-overview-heading-row">
        <h1 id="project-overview-title">{project.title}</h1>
        <div className="project-overview-lede" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
      </div>
      <dl className="project-overview-meta">
        {meta.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
    </div>
  </section>;
}

function OverviewArtwork() {
  return <section className="project-overview-feature" aria-label="Featured project interface">
    <Image src="/assets/project-overview/feature-preview.png" alt="Featured product interface in a dimensional frame" width={1280} height={880} priority sizes="(max-width: 760px) calc(100vw - 32px), min(1280px, calc(100vw - 48px))" />
  </section>;
}

function ProjectStoryPanels() {
  return <div className="project-overview-panels">
    {overviewPanels.map((panel) => <figure className="project-overview-panel" key={panel.src}>
      <Image src={panel.src} alt={panel.alt} width={panel.width} height={panel.height} sizes="(max-width: 760px) calc(100vw - 32px), min(1280px, calc(100vw - 48px))" />
      <figcaption className="sr-only">{panel.alt}</figcaption>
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
          <Link className="project-overview-related-image" href={`/projects/${encodeURIComponent(project.id)}`} aria-label={`View ${project.title} project overview`}>
            {project.image ? <Image src={project.image} alt={project.imageAlt || project.title} fill sizes="(max-width: 760px) 88vw, 42vw" /> : <span aria-hidden="true" />}
          </Link>
          <h3><Link href={`/projects/${encodeURIComponent(project.id)}`}>{project.title}</Link></h3>
          <div className="project-overview-related-description" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
          <span className="project-overview-related-tag">{project.category}</span>
        </article>)}
      </div>
    </div>
  </section>;
}

function ProjectOverviewContent({ project, content }: { project: Project; content: SiteContent }) {
  return <>
    <HomeNavbar page="service-detail" />
    <main className="project-overview-page">
      <DetailHero project={project} />
      <OverviewArtwork />
      <ProjectStoryPanels />
      <RelatedProjects current={project} items={content.projectsPage.items} />
      <TestimonialsSection />
      <ImmersiveMotionCTA />
      <section className="faq-section project-overview-faq" id="faq"><div className="faq-wrap"><h2>{content.faq.heading}</h2><HomeFaqAccordion /></div></section>
      <ServiceContact />
    </main>
    <ServiceFooter />
  </>;
}

export function ProjectOverviewPage({ content, project }: { content: SiteContent; project: Project }) {
  return <SiteContentProvider content={content}><ProjectOverviewContent content={content} project={project} /></SiteContentProvider>;
}
