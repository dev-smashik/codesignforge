"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import type { SiteContent } from "@/lib/site-content";

const filters = [
  "All Projects",
  "Branding",
  "Mobile Apps",
  "SaaS",
  "UI/UX Design",
  "Web Development",
  "Webflow",
  "Framer",
  "Custom Software Development",
];

const featuredProjects = [
  {
    title: "Sellora | SaaS Sales Dashboard UI/UX Design",
    description: "Sellora is a modern SaaS sales dashboard UI concept designed to help businesses track sales performance, manage orders, and make clearer decisions.",
    category: "UI/UX Design",
  },
  {
    title: "Employee Management Web App UI Design",
    description: "Designed a clean and modern HRMS (Human Resource Management System) dashboard for System.erp, an all-in-one employee management platform.",
    category: "Web Development",
  },
  {
    title: "Sellora | SaaS Sales Dashboard UI/UX Design",
    description: "Sellora is a modern SaaS sales dashboard UI concept designed to help businesses track sales performance, manage orders, and make clearer decisions.",
    category: "UI/UX Design",
  },
  {
    title: "Employee Management Web App UI Design",
    description: "Designed a clean and modern HRMS (Human Resource Management System) dashboard for System.erp, an all-in-one employee management platform.",
    category: "Web Development",
  },
];

type ProjectCard = {
  title: string;
  description: string;
  category: string;
  image?: string;
};

function ProjectsPageContent() {
  const content = useSiteContent();
  const [activeFilter, setActiveFilter] = useState("All Projects");
  const [showMore, setShowMore] = useState(false);

  const projects = useMemo<ProjectCard[]>(() => {
    const extraProjects = showMore
      ? content.caseStudies.items.map((project) => ({
          title: project.title,
          description: project.results.join(" · "),
          category: project.category,
          image: project.image,
        }))
      : [];
    const allProjects = [...featuredProjects, ...extraProjects];
    if (activeFilter === "All Projects") return allProjects;
    return allProjects.filter((project) => {
      const searchable = `${project.title} ${project.description} ${project.category}`.toLowerCase();
      if (activeFilter === "SaaS") return searchable.includes("saas") || searchable.includes("sales dashboard");
      if (activeFilter === "Mobile Apps") return searchable.includes("mobile app");
      if (activeFilter === "Custom Software Development") return searchable.includes("software") || searchable.includes("automation");
      return searchable.includes(activeFilter.toLowerCase());
    });
  }, [activeFilter, content.caseStudies.items, showMore]);

  return (
    <>
      <HomeNavbar page="projects" />
      <main className="projects-page" id="projects">
        <div className="projects-content">
          <section className="projects-hero" aria-labelledby="projects-title">
            <div className="projects-intro">
              <div className="projects-intro-copy">
                <div>
                  <h1 id="projects-title">Our Work Speaks for Itself.</h1>
                  <p>Explore a selection of digital products, brands, and experiences we&apos;ve brought to life through thoughtful design, strategic thinking, and modern engineering.</p>
                </div>
                <div className="projects-hero-actions">
                  <a className="projects-primary-action" href="/home#contact">
                    <span>Book a free strategy call</span>
                    <Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
                  </a>
                  <span className="projects-action-divider" aria-hidden="true" />
                  <div className="projects-stat"><strong>10+</strong><span>Product Launched</span></div>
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
              {filters.map((filter) => (
                <button
                  aria-pressed={activeFilter === filter}
                  className={activeFilter === filter ? "is-active" : ""}
                  key={filter}
                  onClick={() => setActiveFilter(filter)}
                  type="button"
                >
                  {filter}
                </button>
              ))}
            </div>

            {projects.length ? (
              <div className="projects-grid">
                {projects.map((project, index) => (
                  <article className="projects-card" key={`${project.title}-${project.category}-${index}`}>
                    {project.image ? (
                      <div className="projects-card-image"><Image src={project.image} alt={project.title} width={632} height={312} /></div>
                    ) : (
                      <div className="projects-card-image" role="img" aria-label={`${project.title} preview`} />
                    )}
                    <div className="projects-card-copy">
                      <h2>{project.title}</h2>
                      <p>{project.description}</p>
                      <span className="projects-card-category">{project.category}</span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="projects-empty">More projects in this category are coming soon.</p>
            )}

            {!showMore && activeFilter === "All Projects" && (
              <button className="projects-show-more" onClick={() => setShowMore(true)} type="button">
                <span>Show More</span>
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
