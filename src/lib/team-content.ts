import "server-only";
import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { defaultSiteContent, type SiteContent } from "@/lib/site-content";
import { normalizePricingFooterLink } from "@/lib/website-content";
import { blogPostSchema, blogPostWriteData } from "@/lib/blog-post-admin";
import { revalidateBlog, slugify } from "@/lib/blog-admin";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import type { TeamResource } from "@/lib/team-permissions";
import { serviceSlug } from "@/lib/service-detail-content";
import { createBlankProjectOverview } from "@/lib/project-sections";
import { hasProjectUrlCollision } from "@/lib/project-urls";

export type ContentRecord = Record<string, unknown>;
type Db = Prisma.TransactionClient;
const object = (v: unknown): ContentRecord => v && typeof v === "object" && !Array.isArray(v) ? v as ContentRecord : {};
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;
function stable(v: unknown): string {
  if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => JSON.stringify(k) + ":" + stable(x)).join(",") + "}";
  return JSON.stringify(v) ?? "null";
}
export const contentHash = (v: unknown) => createHash("sha256").update(stable(v)).digest("hex");
function merge(base: unknown, override: unknown): unknown {
  if (!base || typeof base !== "object" || Array.isArray(base) || !override || typeof override !== "object" || Array.isArray(override)) return override ?? base;
  const result = { ...object(base) };
  for (const [k, v] of Object.entries(override)) result[k] = merge(result[k], v);
  return result;
}
function siteContent(raw: unknown) { return normalizePricingFooterLink(merge(defaultSiteContent, raw) as SiteContent); }
function itemId(item: ContentRecord) { return String(item.id || "legacy-" + contentHash(String(item.title ?? "")).slice(0, 24)); }
function blogRecord(p: { id: string; slug: string; title: string; description: string; tags: string; cover: string; author: string; authorImage: string; authorId: string | null; bodyHtml: string; published: boolean; seoTitle: string; metaDescription: string; primaryKeyword: string; secondaryKeywords: string; searchIntent: string; reviewer: string; lastReviewedAt: Date | null }) {
  return { id: p.id, slug: p.slug, title: p.title, description: p.description, tags: p.tags, cover: p.cover, author: p.author, authorImage: p.authorImage, authorId: p.authorId ?? "", bodyHtml: p.bodyHtml, published: p.published, seoTitle: p.seoTitle, metaDescription: p.metaDescription, primaryKeyword: p.primaryKeyword, secondaryKeywords: p.secondaryKeywords, searchIntent: p.searchIntent, reviewer: p.reviewer, lastReviewedAt: p.lastReviewedAt?.toISOString() ?? "" };
}
export async function records(resource: TeamResource, db: Db = prisma): Promise<ContentRecord[]> {
  if (resource === "blogs") return (await db.blogPost.findMany({ where: { deletedAt: null, draftExpiresAt: null }, orderBy: { updatedAt: "desc" } })).map(blogRecord);
  const saved = await db.websiteContent.findUnique({ where: { id: "home" } });
  const site = siteContent(saved?.content);
  const items = resource === "projects" ? site.projectsPage.items : site.servicePage.services.items;
  return items.map((item) => ({ ...item, id: itemId(item as ContentRecord) }));
}
export async function recordFor(resource: TeamResource, id: string, db: Db = prisma) {
  return (await records(resource, db)).find((item) => item.id === id) ?? null;
}
const short = z.string().trim().max(1000);
const mediaPath = z.string().max(1000).refine(v => !v || /^\/(?![\/\\])/.test(v), "Use a local image path or upload an image.");
const sectionSchema = z.object({
  id: z.string().max(80), enabled: z.boolean().optional(), heading: short.optional(), body: z.string().max(200000).optional(),
  attribution: short.optional(),
  images: z.array(z.object({ src: mediaPath, alt: short }).passthrough()).max(10).optional(),
  cards: z.array(z.object({ heading: short, body: z.string().max(20000), bullets: z.array(short).max(50) }).passthrough()).max(30).optional(),
}).passthrough();
const overviewSchema = z.object({
  client: short.optional(), duration: short.optional(), industry: short.optional(), year: short.optional(), tools: short.optional(),
  heroImage: mediaPath.optional(), heroImageAlt: short.optional(), behanceUrl: short.optional(), liveUrl: short.optional(),
  headingFont: short.optional(), bodyFont: short.optional(),
  toolIcons: z.array(z.object({ name: short, label: short, bg: short, color: short, image: mediaPath }).passthrough()).max(40).optional(),
  blocks: z.array(z.object({ id: short.optional(), heading: short.optional(), body: z.string().max(200000).optional(), image: mediaPath.optional(), imageAlt: short.optional(), layout: short.optional() }).passthrough()).max(100).optional(),
  sections: z.array(sectionSchema).max(20).optional(),
  studioBlocks: z.array(z.object({
    id: short, type: z.enum(["image", "grid", "text", "video", "section"]),
    images: z.array(z.object({ src: mediaPath, alt: short })).max(3).optional(),
    heading: short.optional(), body: z.string().max(200000).optional(),
    url: z.string().max(1000).optional(), sectionId: short.optional(),
  })).max(100).optional(),
  studioSpacing: z.number().int().min(0).max(64).optional(),
}).passthrough();
const project = z.object({ title: z.string().trim().min(3).max(200), description: z.string().max(200000), category: short, tags: z.array(z.string().max(100)).max(30), image: mediaPath, imageAlt: short, slug: z.string().trim().max(120).optional(), overview: overviewSchema.optional() });
const service = z.object({ title: z.string().trim().min(3).max(200), description: z.string().max(200000), bullets: z.array(z.string().max(300)).max(40), imageSrc: mediaPath, imageAlt: short });
export function validateRecord(resource: TeamResource, value: unknown): ContentRecord {
  if (resource === "blogs") {
    const data = blogPostSchema.parse(value);
    mediaPath.parse(data.cover);
    mediaPath.parse(data.authorImage);
    return { ...data, slug: slugify(data.slug || data.title), bodyHtml: sanitizeRichTextHtml(data.bodyHtml), published: true };
  }
  if (resource === "projects") {
    const data = project.parse(value);
    if (data.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) throw new WorkflowError("Use a lowercase, hyphen-separated project slug.");
    if (data.overview) {
      const overview = { ...data.overview };
      if (Array.isArray(overview.sections)) overview.sections = overview.sections.map((s) => {
        return { ...s, body: sanitizeRichTextHtml(String(s.body ?? "")) };
      });
      if (Array.isArray(overview.blocks)) overview.blocks = overview.blocks.map((block) => {
        const b = object(block);
        return { ...b, body: sanitizeRichTextHtml(String(b.body ?? "")) };
      });
      if (Array.isArray(overview.studioBlocks)) overview.studioBlocks = overview.studioBlocks.map(block => ({
        ...block, body: sanitizeRichTextHtml(block.body ?? ""),
      }));
      for (const key of ["behanceUrl", "liveUrl", "heroImage"]) {
        const url = overview[key];
        if (typeof url === "string" && url && !/^(https?:\/\/|\/(?!\/)|#)/i.test(url)) throw new WorkflowError("Use a valid project link or local path.");
      }
      return { ...data, overview, description: sanitizeRichTextHtml(data.description) };
    }
    return { ...data, description: sanitizeRichTextHtml(data.description) };
  }
  const data = service.parse(value);
  if (!serviceSlug(data.title)) throw new WorkflowError("Use a service title that produces a valid URL.");
  return { ...data, description: sanitizeRichTextHtml(data.description) };
}
export class WorkflowError extends Error { constructor(message: string, public status = 400) { super(message); } }

async function promoteAssets(tx: Db, value: ContentRecord, authorId: string, resource: string) {
  const ids = new Set<string>();
  const pattern = /\/api\/team\/assets\/([a-f0-9-]{36})/gi;
  const collect = (v: unknown): void => {
    if (typeof v === "string") for (const match of v.matchAll(pattern)) ids.add(match[1]);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
  };
  collect(value);
  if (!ids.size) return value;
  const assets = await tx.teamAsset.findMany({ where: { id: { in: [...ids] }, ownerId: authorId, resource } });
  if (assets.length !== ids.size) throw new WorkflowError("A draft image is unavailable or belongs to another account.", 409);
  for (const asset of assets) await tx.imageAsset.upsert({
    where: { id: asset.id },
    create: { id: asset.id, fileName: "workspace-image.webp", mimeType: asset.mimeType, data: asset.data },
    update: {},
  });
  const replace = (v: unknown): unknown => {
    if (typeof v === "string") return v.replace(pattern, "/api/media/images/$1");
    if (Array.isArray(v)) return v.map(replace);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, replace(x)]));
    return v;
  };
  return replace(value) as ContentRecord;
}

export async function publishRevision(tx: Db, revision: { resource: string; recordId: string; operation: string; baseHash: string; proposed: unknown; authorId: string }) {
  const resource = revision.resource as TeamResource;
  // Serialize edits to the shared site document and lock blog rows during approval.
  if (resource !== "blogs") {
    await tx.websiteContent.upsert({ where: { id: "home" }, create: { id: "home", content: json(defaultSiteContent) }, update: {} });
    await tx.$queryRaw`SELECT id FROM "website_content" WHERE id = 'home' FOR UPDATE`;
  } else {
    await tx.$queryRaw`SELECT id FROM "blog_posts" WHERE id = ${revision.recordId} FOR UPDATE`;
  }
  const current = await recordFor(resource, revision.recordId, tx);
  if (contentHash(current) !== revision.baseHash) throw new WorkflowError("Published content changed. Create a new revision from the latest version.", 409);
  if (revision.operation !== "create" && !current) throw new WorkflowError("Content no longer exists.", 409);
  if (revision.operation === "create" && current) throw new WorkflowError("Content already exists.", 409);
  const next = revision.operation === "delete" ? null : await promoteAssets(tx, validateRecord(resource, revision.proposed), revision.authorId, resource);
  if (resource === "blogs") {
    if (!next) {
      await tx.blogPost.update({ where: { id: revision.recordId }, data: { deletedAt: new Date(), draftExpiresAt: null } });
      await tx.deletedBlogSlug.upsert({ where: { slug: String(current!.slug) }, create: { slug: String(current!.slug) }, update: {} });
    } else {
      const parsed = blogPostSchema.parse(next);
      const write = await blogPostWriteData(parsed, String(next.slug), { draftExpiresAt: null }, tx);
      if ("error" in write) throw new WorkflowError(write.error ?? "Invalid blog author.");
      if (current) await tx.blogPost.update({ where: { id: revision.recordId }, data: { ...write.data, deletedAt: null } });
      else {
        const deleted = await tx.blogPost.findUnique({ where: { id: revision.recordId } });
        if (deleted?.deletedAt) await tx.blogPost.update({ where: { id: revision.recordId }, data: { ...write.data, deletedAt: null } });
        else await tx.blogPost.create({ data: { id: revision.recordId, ...write.data } });
      }
      await tx.deletedBlogSlug.deleteMany({ where: { slug: String(next.slug) } });
    }
  } else {
    const saved = await tx.websiteContent.findUniqueOrThrow({ where: { id: "home" } });
    const site = siteContent(saved.content);
    if (resource === "projects") {
      const items = site.projectsPage.items as ContentRecord[];
      const index = items.findIndex((item) => itemId(item) === revision.recordId);
      if (!next) {
        if (index >= 0) items.splice(index, 1);
        const page = site.projectsPage as typeof site.projectsPage & { hiddenProjectIds?: string[] };
        page.hiddenProjectIds = [...new Set([...(page.hiddenProjectIds ?? []), revision.recordId])];
      } else {
        const blankOverview = createBlankProjectOverview();
        const item = { ...(index >= 0 ? items[index] : {}), ...next,
          ...(index < 0 ? { overview: { ...blankOverview, ...object(next.overview) } } : {}), id: revision.recordId };
        if (index >= 0) items[index] = item; else items.push(item);
        if (hasProjectUrlCollision(items)) throw new WorkflowError("Project URL already exists.", 409);
        const page = site.projectsPage as typeof site.projectsPage & { hiddenProjectIds?: string[] };
        page.hiddenProjectIds = (page.hiddenProjectIds ?? []).filter((id) => id !== revision.recordId);
      }
    } else {
      const items = site.servicePage.services.items as ContentRecord[];
      const homeItems = site.services.items as ContentRecord[];
      const index = items.findIndex((item) => itemId(item) === revision.recordId);
      const oldSlug = current ? serviceSlug(String(current.title)) : "";
      const newSlug = next ? serviceSlug(String(next.title)) : "";
      const redirects = (site as SiteContent & { serviceRedirects?: Record<string, string> }).serviceRedirects ?? {};
      if (next && [...items, ...homeItems].some((item) => {
        const slug = serviceSlug(String(item.title));
        return slug === newSlug && slug !== oldSlug;
      })) throw new WorkflowError("A service already uses this URL.", 409);
      if (!next) {
        if (index >= 0) items.splice(index, 1);
        for (let i = homeItems.length - 1; i >= 0; i--) if (serviceSlug(String(homeItems[i].title)) === oldSlug) homeItems.splice(i, 1);
        for (const key of Object.keys(redirects)) if (redirects[key] === oldSlug || key === oldSlug) delete redirects[key];
      }
      else {
        const item = { ...(index >= 0 ? items[index] : {}), ...next, id: revision.recordId };
        if (index >= 0) items[index] = item; else items.push(item);
        const homeIndex = homeItems.findIndex((entry) => serviceSlug(String(entry.title)) === oldSlug);
        if (homeIndex >= 0) homeItems[homeIndex] = { ...homeItems[homeIndex], ...next };
        else if (!oldSlug) homeItems.push({ ...next });
        if (oldSlug && oldSlug !== newSlug) {
          for (const key of Object.keys(redirects)) if (redirects[key] === oldSlug) redirects[key] = newSlug;
          redirects[oldSlug] = newSlug;
          delete redirects[newSlug];
          if (site.serviceDetails.overrides[oldSlug] && !site.serviceDetails.overrides[newSlug]) site.serviceDetails.overrides[newSlug] = site.serviceDetails.overrides[oldSlug];
        }
      }
      (site as SiteContent & { serviceRedirects?: Record<string, string> }).serviceRedirects = redirects;
    }
    await tx.websiteContent.update({ where: { id: "home" }, data: { content: json(site) } });
  }
  return { resource, oldSlug: String(current?.slug ?? ""), newSlug: String(next?.slug ?? "") };
}
export function invalidateContent(result: { resource: TeamResource; oldSlug: string; newSlug: string }) {
  if (result.resource === "blogs") { revalidateBlog(result.oldSlug || undefined); revalidateBlog(result.newSlug || undefined); }
  else {
    revalidatePath("/");
    revalidatePath(result.resource === "projects" ? "/projects" : "/services");
    revalidatePath(result.resource === "projects" ? "/projects/[slug]" : "/services/[slug]", "page");
    revalidatePath("/sitemap.xml");
  }
}
