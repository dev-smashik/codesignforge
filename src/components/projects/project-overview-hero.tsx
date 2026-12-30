"use client";

import Image from "next/image";
import { resolveProjectOverview, toolIconFor, type OverviewProject } from "@/lib/project-overview";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { HeroGradientBars } from "@/components/ui/hero-gradient-bars";

type ProjectHeroInput = Pick<OverviewProject, "title" | "description" | "category" | "tags" | "overview">;

export function ProjectOverviewHero({ project }: { project: ProjectHeroInput }) {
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
    <HeroGradientBars />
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

export function ProjectOverviewArtwork({ project }: { project: ProjectHeroInput }) {
  const overview = resolveProjectOverview(project.overview);
  const image = /^(\/(?![\/\\])|https:\/\/)/i.test(overview.heroImage) ? overview.heroImage : "";
  return <section className="project-overview-feature" aria-label="Featured project interface">
    <div className="project-overview-feature-placeholder">{image && <Image src={image} alt={overview.heroImageAlt || project.title} fill sizes="(max-width: 760px) 92vw, 1280px" style={{ objectFit: "cover" }} unoptimized />}</div>
  </section>;
}

