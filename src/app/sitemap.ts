import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";
import { getWebsiteContent } from "@/lib/website-content";
import { serviceSlug } from "@/lib/service-detail-content";
import type { OverviewProject } from "@/lib/project-overview";
import { getBlogPosts } from "@/lib/blog";
import { prisma } from "@/lib/prisma";

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const content = await getWebsiteContent();
  // All editable site copy lives in one document, so its updatedAt is the
  // real modification time for every content-driven page.
  let contentUpdatedAt = now;
  let contentAvailable = true;
  try {
    const row = await prisma.websiteContent.findUnique({ where: { id: "home" }, select: { updatedAt: true } });
    if (row?.updatedAt) contentUpdatedAt = row.updatedAt;
  } catch {
    // Database unavailable: only emit the always-existing static pages so the
    // sitemap never lists fallback content URLs that may 404.
    contentAvailable = false;
  }

  const staticPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: contentUpdatedAt, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/services`, lastModified: contentUpdatedAt, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/projects`, lastModified: contentUpdatedAt, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/pricing`, lastModified: contentUpdatedAt, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/about`, lastModified: contentUpdatedAt, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/contact`, lastModified: contentUpdatedAt, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/privacy-policy`, lastModified: contentUpdatedAt, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms-and-conditions`, lastModified: contentUpdatedAt, changeFrequency: "yearly", priority: 0.3 },
  ];

  const serviceItems = [
    ...(content.servicePage?.services?.items ?? []),
    ...(content.services?.items ?? []),
  ] as Array<{ title?: string }>;
  const seenServices = new Set<string>();
  const servicePages: MetadataRoute.Sitemap = !contentAvailable ? [] : serviceItems
    .filter((item) => {
      if (!item?.title) return false;
      const slug = serviceSlug(item.title);
      if (seenServices.has(slug)) return false;
      seenServices.add(slug);
      return true;
    })
    .map((item) => ({
      url: `${SITE_URL}/services/${serviceSlug(item.title as string)}`,
      lastModified: contentUpdatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    }));

  const projectPages: MetadataRoute.Sitemap = !contentAvailable ? [] : (content.projectsPage?.items ?? [])
    .filter((item) => item?.id)
    .map((item) => {
      const slug = ((item as OverviewProject).slug?.trim() || item.id) as string;
      return {
        url: `${SITE_URL}/projects/${encodeURIComponent(slug)}`,
        lastModified: contentUpdatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      };
    });

  const blogPosts = contentAvailable ? await getBlogPosts() : [];
  const blogPages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/blog`, lastModified: contentUpdatedAt, changeFrequency: "weekly" as const, priority: 0.8 },
    ...blogPosts.map((post) => ({
      url: `${SITE_URL}/blog/${post.slug}`,
      lastModified: post.updatedAt
        ? new Date(post.updatedAt)
        : post.date ? new Date(`${post.date}T00:00:00`) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];

  let authorPages: MetadataRoute.Sitemap = [];
  try {
    if (!contentAvailable) throw new Error("content unavailable");
    const authorRows = await prisma.author.findMany({
      where: { posts: { some: { published: true, deletedAt: null } } },
      select: { slug: true, updatedAt: true },
    });
    authorPages = authorRows.map((author) => ({
      url: `${SITE_URL}/authors/${author.slug}`,
      lastModified: author.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
  } catch {
    // Database unavailable: skip author pages rather than failing the sitemap.
  }

  return [...staticPages, ...servicePages, ...projectPages, ...blogPages, ...authorPages];
}
