import { projectOverviewHref, type OverviewProject } from "@/lib/project-overview";
import { resolveProjectSections } from "@/lib/project-sections";

export type FeaturedCard = { id: string; label: string; title: string; category: string; tags: string[]; description: string; results: string[]; image: string; imageAlt: string; href: string };
type LegacyCard = { id?: string; title: string; category: string; tags: string[]; results: string[]; image?: string; imageSrc?: string; imageAlt?: string; link?: string };

export function featuredIds(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === "string" && Boolean(id.trim())))].slice(0, 3) : [];
}

function plainText(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
}

export function featuredProjectCards(ids: string[] | null | undefined, projects: OverviewProject[], legacy: LegacyCard[]): FeaturedCard[] {
  if (ids == null) return legacy.slice(0, 3).map((item, index) => ({
    id: item.id || `legacy-${index}`, label: item.tags[0] || item.category, title: item.title, category: item.category,
    tags: item.tags, description: "", results: item.results, image: item.image || item.imageSrc || "", imageAlt: item.imageAlt || item.title, href: item.link?.trim() || "/projects",
  }));
  return featuredIds(ids).flatMap(id => {
    const project = projects.find(p => p.id === id);
    if (!project) return [];
    const outcome = resolveProjectSections(project.overview?.sections, project.overview?.blocks ?? []).find(s => s.id === "outcome" && s.enabled);
    return [{ id, label: project.overview?.client || project.title, title: project.title, category: project.category,
      tags: project.tags, description: plainText(project.description), results: outcome?.cards.map(c => plainText(c.heading)).filter(Boolean) || [],
      image: project.overview?.heroImage || project.image || "", imageAlt: project.overview?.heroImage ? (project.overview.heroImageAlt || project.title) : (project.imageAlt || project.title), href: projectOverviewHref(project) }];
  });
}
