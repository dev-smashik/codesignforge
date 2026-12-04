"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { projectOverviewHref } from "@/lib/project-overview";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

type ProjectCard = {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image?: string;
  imageAlt: string;
};

function ProjectsPageContent() {
  const content = useSiteContent();
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const page = content.projectsPage;
  const allProjectsFilter = page.filters[0] ?? "All Projects";
  const selectedFilter = activeFilter ?? allProjectsFilter;

  const projects = useMemo<ProjectCard[]>(() => {
    if (selectedFilter === allProjectsFilter) return page.items;
    const selectedTag = selectedFilter.trim().normalize("NFKC").toLocaleLowerCase();
    return page.items.filter((project) => project.tags.some((tag) => tag.trim().normalize("NFKC").toLocaleLowerCase() === selectedTag));
  }, [allProjectsFilter, page.items, selectedFilter]);
  const visibleProjects = showAll ? projects : projects.slice(0, 4);

  return (
    <>
      <HomeNavbar page="projects" />
      <main className="projects-page" id="projects">
        <div className="projects-content">
          <section className="projects-hero" aria-labelledby="projects-title">
            <div className="projects-intro">
              <div className="projects-intro-copy">
                <div>
                  <h1 id="projects-title">{page.heading}</h1>
                  <p>{page.description}</p>
                </div>
                <div className="projects-hero-actions">
                  <a className="projects-primary-action" href="/booking">
                    <span>{page.action}</span>
                    <Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
                  </a>
                  <span className="projects-action-divider" aria-hidden="true" />
                  <div className="projects-stat"><strong>{page.statValue}</strong><span>{page.statLabel}</span></div>
                </div>
              </div>
              {content.video.src ? (
                <video className="projects-video" src={content.video.src} controls playsInline aria-label={content.video.title} />
              ) : (
                <div className="projects-video projects-video-placeholder" role="img" aria-label="Project video preview" />
              )}
            </div>
          </section>

          <section className="projects-listing" aria-label="Project gallery">
            <div className="projects-filter-list" role="group" aria-label="Filter projects">
              {page.filters.map((filter) => (
                <button
                  aria-pressed={selectedFilter === filter}
                  className={selectedFilter === filter ? "is-active" : ""}
                  key={filter}
                  onClick={() => { setActiveFilter(filter); setShowAll(false); }}
                  type="button"
                >
                  {filter}
                </button>
              ))}
            </div>

            {projects.length ? (
              <div className="projects-grid">
                {visibleProjects.map((project: ProjectCard) => (
                  <article className="projects-card" key={project.id}>
                    <Link className="projects-card-open" href={projectOverviewHref(project)} aria-label={`View ${project.title} project overview`}>
                      {project.image ? (
                        <div className="projects-card-image"><Image src={project.image} alt={project.imageAlt || project.title} width={632} height={312} /></div>
                      ) : (
                        <div className="projects-card-image" role="img" aria-label={project.imageAlt || `${project.title} preview`} />
                      )}
                      <div className="projects-card-copy">
                        <h2>{project.title}</h2>
                        <div className="projects-card-description" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(project.description) }} />
                        <div className="projects-card-tags">{(project.tags.length ? project.tags : [project.category]).map((tag) => <span className="projects-card-category" key={tag}>{tag}</span>)}</div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="projects-empty">{page.emptyMessage}</p>
            )}

            {!showAll && projects.length > visibleProjects.length && (
              <button className="projects-show-more" onClick={() => setShowAll(true)} type="button">
                <span>{page.showMore}</span>
                <Image src="/assets/case-studies/1e04d.svg" alt="" width={16} height={16} />
              </button>
            )}
          </section>
        </div>
      </main>
      <ServiceContact />
      <ServiceFooter />
    </>
  );
}

export function ProjectsPage({ content }: { content: SiteContent }) {
  return <SiteContentProvider content={content}><ProjectsPageContent /></SiteContentProvider>;
}
