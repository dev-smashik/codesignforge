"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, type ReactNode } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { ImmersiveMotionCTA } from "@/components/home/immersive-motion-cta";
import { Accordion as HomeFaqAccordion, TestimonialsSection } from "@/components/home/home-page";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";
import { googleFontsStylesheet, projectOverviewHref, resolveProjectOverview, toolIconFor, type OverviewProject } from "@/lib/project-overview";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { ProjectSectionContent } from "@/components/projects/project-section-content";

type Project = SiteContent["projectsPage"]["items"][number] & OverviewProject;

function DetailHero({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const category = project.tags?.length ? project.tags.join(" · ") : project.category;
  const behanceUrl = /^https:\/\//i.test(overview.behanceUrl) ? overview.behanceUrl : "";
  const liveUrl = /^https:\/\//i.test(overview.liveUrl) || /^#[\w-]+$/.test(overview.liveUrl) ? overview.liveUrl : "";
  const toolNames = overview.tools.split(",").map((tool) => tool.trim()).filter(Boolean);
  const meta = [
    ["Client", overview.client],
    ["Duration", overview.duration],
  ] as const;

  return <section className="project-overview-hero" aria-labelledby="project-overview-title">
    <div className="project-overview-hero-bars" aria-hidden="true">
      {Array.from({ length: 15 }, (_, index) => {
        const position = index / 14;
        const distanceFromCenter = Math.abs(position - 0.5) * 2;
        const scale = 0.3 + 0.7 * Math.pow(distanceFromCenter, 1.2);
        return <span key={index} style={{ "--bar-scale": scale, animationDelay: `${index * 0.1}s` } as CSSProperties} />;
      })}
    </div>
    <div className="project-overview-hero-content">
      <div className="project-overview-heading-row">
        <h1 id="project-overview-title">{project.title}</h1>
        <div className="project-overview-intro">
          <div className="project-overview-lede" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
          <div className="project-overview-actions">
            {behanceUrl && <a className="project-overview-action project-overview-action--primary" href={behanceUrl} target="_blank" rel="noreferrer">Behance Preview <img src="/assets/project-overview/arrow-right.svg" alt="" aria-hidden="true" /></a>}
            {liveUrl && <a className="project-overview-action project-overview-action--secondary" href={liveUrl} {...(liveUrl.startsWith("https://") ? { target: "_blank", rel: "noreferrer" } : {})}>Live Preview <img src="/assets/project-overview/eye.svg" alt="" aria-hidden="true" /></a>}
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
  const image = /^(\/(?![\/\\])|https:\/\/)/i.test(overview.heroImage) ? overview.heroImage : "";
  return <section className="project-overview-feature" aria-label="Featured project interface">
    <div className="project-overview-feature-placeholder">{image && <Image src={image} alt={overview.heroImageAlt || project.title} fill sizes="(max-width: 760px) 92vw, 1280px" style={{ objectFit: "cover" }} unoptimized />}</div>
  </section>;
}

function ProjectStoryIntro({ project }: { project: Project }) {
  const overview = resolveProjectOverview(project.overview);
  const details = [
    ["Industry", overview.industry],
    ["Services", project.tags?.length ? project.tags.join(" · ") : project.category],
    ["Duration", overview.duration],
    ["Year", overview.year || "2026"],
  ];

  return <section className="project-overview-story-intro" aria-labelledby="project-story-title">
    <div className="project-overview-story-intro-inner">
      <p className="project-overview-eyebrow"><span aria-hidden="true" />Project Overview</p>
      <div className="project-overview-story-copy">
        <h2 id="project-story-title">We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.</h2>
        <p className="project-overview-story-summary">We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.</p>
        <dl className="project-overview-story-meta">
          {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
        </dl>
      </div>
    </div>
  </section>;
}

function ProjectProblemSection() {
  const copy = Array.from({ length: 3 }, (_, index) => `Problem ${index + 1}`);

  return <section className="project-overview-card-section project-overview-problems" aria-labelledby="project-problems-title">
    <div className="project-overview-card-section-inner">
      <header className="project-overview-section-heading">
        <p className="project-overview-eyebrow"><span aria-hidden="true" />Problems</p>
        <div><h2 id="project-problems-title">We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.</h2></div>
      </header>
      <div className="project-overview-challenge-grid">
        {copy.map((label) => <article className="project-overview-challenge-card" key={label}>
          <span className="project-overview-challenge-label">{label}</span>
          <span className="project-overview-card-divider" aria-hidden="true" />
          <p>Get multiple offers fast and commit with confidence to the right product experience.</p>
        </article>)}
      </div>
    </div>
  </section>;
}

function ProjectSolutionSection() {
  const copy = Array.from({ length: 3 }, (_, index) => `Solution ${index + 1}`);

  return <section className="project-overview-card-section project-overview-solutions" aria-labelledby="project-solutions-title">
    <div className="project-overview-card-section-inner">
      <header className="project-overview-section-heading">
        <p className="project-overview-eyebrow"><span aria-hidden="true" />Solutions</p>
        <div><h2 id="project-solutions-title">We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.</h2><p>We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.</p></div>
      </header>
      <div className="project-overview-solution-grid">
        {copy.map((label, index) => <article className={`project-overview-solution-card project-overview-solution-card--${index + 1}`} key={label}>
          <span className="project-overview-solution-label">Problem {index + 1}</span>
          <span className="project-overview-card-divider" aria-hidden="true" />
          <p>Get multiple offers fast and commit with confidence to the right product experience.</p>
        </article>)}
      </div>
    </div>
  </section>;
}

function ProjectProcessSection() {
  const steps = [
    ["Research and discovery", "Understand sales teams, business goals, and daily decisions."],
    ["Information architecture", "Organize analytics, orders, and inventory into clear modules."],
    ["Visual & Interaction Design", "Create a clear dashboard and consistent interaction patterns."],
    ["Dev Support & Delivery", "Prepare a complete, scalable design system for implementation."],
  ];

  return <section className="project-overview-process" aria-labelledby="project-process-title">
    <div className="project-overview-process-inner">
      <header>
        <p className="project-overview-eyebrow"><span aria-hidden="true" />Process</p>
        <h2 id="project-process-title">A user-centered design process</h2>
        <div><p>We researched user needs and business goals to set the direction and key features for Sellora.</p></div>
      </header>
      <ol className="project-overview-process-steps">
        {steps.map(([heading, body], index) => <li key={heading}>
          <div className="project-overview-process-card-main">
            <span className="project-overview-process-number">{String(index + 1).padStart(2, "0")}</span>
            <span className="project-overview-process-divider" aria-hidden="true" />
            <h3>{heading}</h3>
            <p>{body}</p>
          </div>
          <ul><li>Research and discovery</li><li>Interface design</li><li>UX flows and prototypes</li><li>Design systems</li></ul>
        </li>)}
      </ol>
    </div>
  </section>;
}

function ResearchSection({ media }: { media: (index: number, paired?: boolean) => ReactNode }) {
  const findings = [
    ["HR workflows were scattered:", "Teams managed attendance, leave, and payroll across spreadsheets and separate tools, so we unified every workflow into one platform."],
    ["Different roles, different needs:", "Admins, managers, and employees needed different views, so we designed role-based dashboards and flows for each."],
    ["Data without clarity:", "Dense tables made workforce data hard to read, so we introduced clear charts, KPIs, and visual hierarchy."],
    ["Approvals slowed everything down:", "Manual approvals created delays, so we streamlined requests, notifications, and one-tap actions on web and mobile."],
  ];
  return <section className="project-overview-research" aria-labelledby="project-research-title">
    <div className="project-overview-research-intro">
      <p className="project-overview-eyebrow"><span aria-hidden="true" />Research</p>
      <div><h2 id="project-research-title">UX research &amp; design artifacts</h2><p>For Worktail, our process focused on understanding how HR admins, managers, and employees actually work. We mapped real HR workflows, structured a large feature set into clear modules, and designed an interface that keeps complex data easy to scan, act on, and trust.</p></div>
    </div>
    <div className="project-overview-research-findings"><ul>{findings.map(([title, body]) => <li key={title}><strong>{title}</strong> {body}</li>)}</ul>{media(6)}</div>
  </section>;
}

function ProjectFeatureSection({ eyebrow, heading, description, media, startIndex, variant = "" }: { eyebrow: string; heading: string; description: string; media: (index: number, paired?: boolean) => ReactNode; startIndex: number; variant?: string }) {
  return <section className={`project-overview-feature-story ${variant}`}>
    <div className="project-overview-feature-story-copy"><p className="project-overview-eyebrow"><span aria-hidden="true" />{eyebrow}</p><div><h2>{heading}</h2><p>{description}</p></div></div>
    {variant === "project-overview-design-system" ? <div className="project-overview-design-system-media">{media(startIndex)}<div className="project-overview-image-pair">{media(startIndex + 1, true)}{media(startIndex + 2, true)}</div>{media(startIndex + 3)}</div> : media(startIndex)}
  </section>;
}

function ProjectOutcomeSection() {
  const results = [
    ["Faster onboarding and activation:", "New users reached their first success moment sooner, with less confusion and fewer steps."],
    ["Stronger feature engagement:", "Developers interacted more consistently with AI-assisted workflows and core tools."],
    ["Reduced early drop-off :", "Clear navigation and guided flows improved retention during the first sessions."],
    ["Higher task completion and confidence:", "Users completed key actions faster and trusted AI suggestions more during critical coding moments."],
  ];
  return <section className="project-overview-outcome" aria-labelledby="project-outcome-title">
    <div className="project-overview-feature-story-copy"><p className="project-overview-eyebrow"><span aria-hidden="true" />Result and Outcome</p><div><h2 id="project-outcome-title">Real outcomes, not just redesign</h2><p>We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation.</p><h3>Key Results:</h3><ul>{results.map(([label, text]) => <li key={label}><strong>{label}</strong> {text}</li>)}</ul></div></div>
    <div className="project-overview-outcome-images" aria-label="Project outcome image placeholders"><div className="project-overview-outcome-placeholder" aria-hidden="true" /><div className="project-overview-outcome-placeholder" aria-hidden="true" /></div>
    <blockquote className="project-overview-project-quote"><div className="project-overview-testimonial-placeholder" aria-hidden="true" /><div><p className="project-overview-eyebrow"><span aria-hidden="true" />Testimonials</p><p className="project-overview-project-quote-text">“We needed a platform that could simplify complex HR operations without overwhelming our users. Seative delivered an intuitive, scalable product that our HR teams and employees genuinely enjoy using every day.”</p><footer><strong>Sheikh Muhammad Ashik</strong><span>Co-Founder, CoDesign Forge</span></footer></div></blockquote>
  </section>;
}

function ProjectStoryPanels() {
  const media = (index: number, paired = false) => <figure className={`project-overview-panel project-overview-panel--image${paired ? " project-overview-panel--paired" : ""}`} key={`story-image-${index}`}>
    <div className="project-overview-placeholder" aria-hidden="true" />
  </figure>;
  return <div className="project-overview-panels">
    {media(0)}
    <ProjectProblemSection />
    <div className="project-overview-image-pair project-overview-product-images">{media(1, true)}{media(2, true)}</div>
    <ProjectSolutionSection />
    <div className="project-overview-media-group project-overview-post-solutions-gallery" id="sellora-demo-gallery">{media(3)}<div className="project-overview-image-pair">{media(4, true)}{media(5, true)}</div></div>
    <ProjectProcessSection />
    <ResearchSection media={media} />
    <div className="project-overview-research-gallery-wrap"><div className="project-overview-research-gallery">{media(7)}<div className="project-overview-image-pair">{media(8, true)}{media(9, true)}</div></div></div>
    <ProjectFeatureSection eyebrow="Visual Design" heading="Visual identity and brand story" description="A considered visual language makes sales data easier to understand while giving the Sellora product a distinctive, confident presence." media={media} startIndex={10} variant="project-overview-visual-design" />
    <ProjectFeatureSection eyebrow="Design System" heading="A scalable system for an AI developer platform" description="We are a digital product design and engineering partner helping startups, scaleups, and enterprises build meaningful digital experiences through human centered design, modern technology, and AI powered innovation." media={media} startIndex={11} variant="project-overview-design-system" />
    <ProjectOutcomeSection />
    {media(18)}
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
      {Array.isArray(project.overview?.sections)
        ? <ProjectSectionContent sections={project.overview.sections} details={[["Industry", overview.industry], ["Services", project.tags?.length ? project.tags.join(" · ") : project.category], ["Duration", overview.duration], ["Year", overview.year || "2026"]]} />
        : <><ProjectStoryIntro project={project} /><ProjectStoryPanels /></>}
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
