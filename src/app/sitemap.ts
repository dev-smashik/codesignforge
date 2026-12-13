import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { getWebsiteContent } from "@/lib/website-content";
import { serviceSlug } from "@/lib/service-detail-content";
import type { OverviewProject } from "@/lib/project-overview";
import { getBlogPosts } from "@/lib/blog";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const content = await getWebsiteContent();

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/services`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/projects`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/privacy-policy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms-and-conditions`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const serviceItems = [
    ...(content.servicePage?.services?.items ?? []),
    ...(content.services?.items ?? []),
  ] as Array<{ title?: string }>;
  const seenServices = new Set<string>();
  const servicePages: MetadataRoute.Sitemap = serviceItems
    .filter((item) => {
      if (!item?.title) return false;
      const slug = serviceSlug(item.title);
      if (seenServices.has(slug)) return false;
      seenServices.add(slug);
      return true;
    })
    .map((item) => ({
      url: `${SITE_URL}/services/${serviceSlug(item.title as string)}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const projectPages: MetadataRoute.Sitemap = (content.projectsPage?.items ?? [])
    .filter((item) => item?.id)
    .map((item) => {
      const slug = ((item as OverviewProject).slug?.trim() || item.id) as string;
      return {
        url: `${SITE_URL}/projects/${encodeURIComponent(slug)}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      };
    });

  const blogPosts = await getBlogPosts();
  const blogPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/blog`, lastModified: now, changeFrequency: "weekly" as const, priority: 0.8 },
    ...blogPosts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.date ? new Date(`${post.date}T00:00:00`) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  return [...staticPages, ...servicePages, ...projectPages, ...blogPages];
}
