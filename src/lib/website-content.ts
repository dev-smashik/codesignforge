import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import { defaultSiteContent, normalizeTagList } from "@/lib/site-content";
import { selloraDemoProject } from "@/lib/project-overview";
import type { SiteContent } from "@/lib/site-content";
import { prisma } from "@/lib/prisma";

// When the database is unreachable (e.g. "Can't reach database server at
// pooled.db.prisma.io") every public page would otherwise pay the full
// connection timeout and log a fresh Prisma error per request. Remember the
// failure for a short cooldown and serve the default content immediately
// until it expires, then retry the database.
const DB_UNAVAILABLE_COOLDOWN_MS = 30_000;

const globalForWebsiteContent = globalThis as unknown as {
  websiteContentDbUnavailableUntil?: number;
};

export function normalizePricingFooterLink(content: SiteContent): SiteContent {
  const hidden = (content.projectsPage as SiteContent["projectsPage"] & { hiddenProjectIds?: string[] }).hiddenProjectIds ?? [];
  const normalizeGroups = (groups: SiteContent["footer"]["groups"]) => groups.map((group) => ({
    ...group,
    links: group.links.map((link) => link.label.trim().toLowerCase() === "pricing" ? { ...link, href: "/pricing" } : link),
  }));

  return {
    ...content,
    caseStudies: {
      ...content.caseStudies,
      headline: ["Explore how we combine strategic thinking, thoughtful design, and intelligent engineering to turn ambitious ideas into impactful digital products.", "Digital Products Built Around Real Business Challenges."].includes(content.caseStudies.headline)
        ? defaultSiteContent.caseStudies.headline
        : content.caseStudies.headline,
      subheading: content.caseStudies.subheading === "We turn complex challenges into intuitive digital experiences through strategic thinking, thoughtful design, and scalable engineering. Explore the work behind our approach."
        ? defaultSiteContent.caseStudies.subheading
        : content.caseStudies.subheading,
    },
    projectsPage: {
      ...content.projectsPage,
      items: hidden.includes(selloraDemoProject.id) || content.projectsPage.items.some((project) => project.id === selloraDemoProject.id)
        ? content.projectsPage.items
        : [...content.projectsPage.items, selloraDemoProject],
    },
    // Older saves stored this as an array; the admin edits it as one comma-separated field.
    blogPage: { ...content.blogPage, tags: normalizeTagList(content.blogPage.tags).join(", ") },
    footer: { ...content.footer, groups: normalizeGroups(content.footer.groups) },
    servicePage: {
      ...content.servicePage,
      footer: { ...content.servicePage.footer, groups: normalizeGroups(content.servicePage.footer.groups) },
    },
  };
}

async function loadWebsiteContent(): Promise<SiteContent> {
  // Editable content belongs to the running app's database. Do not bake
  // fallback content into the build when the build has no database access.
  await connection();

  if (Date.now() < (globalForWebsiteContent.websiteContentDbUnavailableUntil ?? 0)) {
    return normalizePricingFooterLink(defaultSiteContent);
  }

  try {
    const saved = await prisma.websiteContent.findUnique({ where: { id: "home" } });
    globalForWebsiteContent.websiteContentDbUnavailableUntil = 0;
    if (saved?.content && typeof saved.content === "object" && !Array.isArray(saved.content)) {
      const merge = (base: unknown, override: unknown): unknown => {
        if (!base || typeof base !== "object" || Array.isArray(base) || !override || typeof override !== "object" || Array.isArray(override)) return override ?? base;
        const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
        for (const [key, value] of Object.entries(override)) result[key] = merge(result[key], value);
        return result;
      };
      return normalizePricingFooterLink(merge(defaultSiteContent, saved.content) as SiteContent);
    }
  } catch (error) {
    globalForWebsiteContent.websiteContentDbUnavailableUntil = Date.now() + DB_UNAVAILABLE_COOLDOWN_MS;
    // Warn once with a concise message instead of console.error-ing the full
    // Prisma error object: Next.js surfaces logged server errors as a
    // dev-overlay error even though the fallback content renders fine.
    const detail = error instanceof Error ? error.message.split("\n").find((line) => line.trim())?.trim() : undefined;
    console.warn(`Could not load saved website content; using defaults.${detail ? ` (${detail})` : ""}`);
  }
  return normalizePricingFooterLink(defaultSiteContent);
}

// Dedupes the generateMetadata() + page calls within a single request so one
// page load issues at most one database query.
export const getWebsiteContent = cache(loadWebsiteContent);
