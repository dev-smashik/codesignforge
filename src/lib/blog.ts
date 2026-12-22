import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Prisma } from "@/generated/prisma/client";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  cover?: string;
  author?: string;
  authorImage?: string;
  /** DB posts linked to an author profile. */
  authorSlug?: string;
  authorRole?: string;
  authorWebsite?: string;
  bodyHtml: string;
  /** DB posts only: last time the row changed. File posts have no update timestamp. */
  updatedAt?: string;
  // Optional SEO/editorial overrides; empty means "use title/description".
  seoTitle?: string;
  metaDescription?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string;
  searchIntent?: string;
  reviewer?: string;
  lastReviewedAt?: string;
  /** DB posts only: public view counter. */
  views?: number;
};

const BLOG_DIR = join(process.cwd(), "src/content/blog");

type BlogRowWithAuthor = Prisma.BlogPostGetPayload<{ include: { authorProfile: true } }>;

/** Single mapping used by every DB query so the public shape stays consistent. */
function toBlogPost(row: BlogRowWithAuthor): BlogPost {
  const profile = row.authorProfile;
  return {
    slug: row.slug,
    title: row.title,
    description: row.description,
    date: row.createdAt.toISOString().slice(0, 10),
    tags: row.tags.split(",").map((t) => t.trim()).filter(Boolean),
    cover: row.cover || undefined,
    // A linked profile is authoritative; the text fields are the legacy fallback.
    author: profile?.name || row.author || undefined,
    authorImage: profile?.image || row.authorImage || undefined,
    authorSlug: profile?.slug,
    authorRole: profile?.role || undefined,
    authorWebsite: profile?.website || undefined,
    bodyHtml: row.bodyHtml,
    updatedAt: row.updatedAt.toISOString(),
    seoTitle: row.seoTitle || undefined,
    metaDescription: row.metaDescription || undefined,
    primaryKeyword: row.primaryKeyword || undefined,
    secondaryKeywords: row.secondaryKeywords || undefined,
    searchIntent: row.searchIntent || undefined,
    reviewer: row.reviewer || undefined,
    lastReviewedAt: row.lastReviewedAt?.toISOString(),
    views: row.views,
  };
}

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  if (!raw.startsWith("---")) return { data: {}, body: raw };
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { data: {}, body: raw };
  const block = raw.slice(3, end);
  const body = raw.slice(end + 4).trim();
  const data: Record<string, string> = {};
  for (const line of block.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (key) data[key] = value;
  }
  return { data, body };
}

async function getDbBlogPosts(): Promise<BlogPost[]> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.blogPost.findMany({
      where: { published: true, deletedAt: null },
      include: { authorProfile: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toBlogPost);
  } catch {
    return [];
  }
}

export async function getAllBlogPostsIncludingDrafts(): Promise<BlogPost[]> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.blogPost.findMany({
      where: { deletedAt: null },
      include: { authorProfile: true },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toBlogPost);
  } catch {
    return [];
  }
}

/**
 * Slugs of starter articles an admin deleted; they must not be re-imported or
 * served from files again. Returns null when the database cannot be read, so
 * callers can fail closed instead of resurrecting deleted articles.
 */
export async function getDeletedBlogSlugs(): Promise<Set<string> | null> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.deletedBlogSlug.findMany({ select: { slug: true } });
    return new Set(rows.map((row) => row.slug));
  } catch {
    return null;
  }
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const [dbPosts, deletedSlugs] = await Promise.all([getDbBlogPosts(), getDeletedBlogSlugs()]);
  // Without the tombstone list we cannot tell which file posts were deleted,
  // so serve none rather than bringing deleted articles back.
  if (deletedSlugs === null) return [];
  const filePosts = (await getFileBlogPosts()).filter((post) => !deletedSlugs.has(post.slug));
  const bySlug = new Map<string, BlogPost>();
  for (const post of filePosts) bySlug.set(post.slug, post);
  for (const post of dbPosts) {
    // Keep the file post's cover when the DB row has none (e.g. seeded posts).
    const filePost = bySlug.get(post.slug);
    bySlug.set(post.slug, {
      ...post,
      cover: post.cover ?? filePost?.cover,
      author: post.author ?? filePost?.author,
      authorImage: post.authorImage ?? filePost?.authorImage,
    });
  }
  return [...bySlug.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** Atomically increments and returns the view count of a DB-backed post. */
export async function recordBlogView(slug: string): Promise<number | undefined> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const updated = await prisma.blogPost.update({
      where: { slug },
      data: { views: { increment: 1 } },
      select: { views: true },
    });
    return updated.views;
  } catch {
    return undefined;
  }
}

export async function getFileBlogPosts(): Promise<BlogPost[]> {
  let files: string[];
  try {
    files = await readdir(BLOG_DIR);
  } catch {
    return [];
  }
  const posts: BlogPost[] = [];
  for (const file of files.filter((f) => f.endsWith(".md")).sort()) {
    const raw = await readFile(join(BLOG_DIR, file), "utf8");
    const { data, body } = parseFrontmatter(raw);
    const slug = file.replace(/\.md$/, "");
    if (!data.title) continue;
    posts.push({
      slug,
      title: data.title,
      description: data.description ?? "",
      date: data.date ?? "",
      tags: (data.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
      cover: data.cover || undefined,
      author: data.author || undefined,
      authorImage: data.authorImage || undefined,
      bodyHtml: body,
    });
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

/** Approximate reading time from the post body (HTML tags stripped). */
export function getReadMinutes(post: BlogPost): number {
  const text = post.bodyHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  return Math.max(1, Math.round(words / 200));
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  const posts = await getBlogPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}
