import "server-only";
import { defaultSiteContent } from "@/lib/site-content";
import type { SiteContent } from "@/lib/site-content";
import { prisma } from "@/lib/prisma";

function normalizePricingFooterLink(content: SiteContent): SiteContent {
  const normalizeGroups = (groups: SiteContent["footer"]["groups"]) => groups.map((group) => ({
    ...group,
    links: group.links.map((link) => link.label.trim().toLowerCase() === "pricing" ? { ...link, href: "/pricing" } : link),
  }));

  return {
    ...content,
    footer: { ...content.footer, groups: normalizeGroups(content.footer.groups) },
    servicePage: {
      ...content.servicePage,
      footer: { ...content.servicePage.footer, groups: normalizeGroups(content.servicePage.footer.groups) },
    },
  };
}

export async function getWebsiteContent(): Promise<SiteContent> {
  try {
    const saved = await prisma.websiteContent.findUnique({ where: { id: "home" } });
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
    console.error("Could not load saved website content; using defaults.", error);
  }
  return normalizePricingFooterLink(defaultSiteContent);
}
