import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  cover?: string;
  author?: string;
  authorImage?: string;
  bodyHtml: string;
  /** DB posts only: last time the row changed. File posts have no update timestamp. */
  updatedAt?: string;
};

const BLOG_DIR = join(process.cwd(), "src/content/blog");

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
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      description: row.description,
      date: row.createdAt.toISOString().slice(0, 10),
      tags: row.tags.split(",").map((t) => t.trim()).filter(Boolean),
      cover: row.cover || undefined,
      author: row.author || undefined,
      authorImage: row.authorImage || undefined,
      bodyHtml: row.bodyHtml,
      updatedAt: row.updatedAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

export async function getAllBlogPostsIncludingDrafts(): Promise<BlogPost[]> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.blogPost.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } });
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      description: row.description,
      date: row.createdAt.toISOString().slice(0, 10),
      tags: row.tags.split(",").map((t) => t.trim()).filter(Boolean),
      cover: row.cover || undefined,
      author: row.author || undefined,
      authorImage: row.authorImage || undefined,
      bodyHtml: row.bodyHtml,
      updatedAt: row.updatedAt.toISOString(),
    }));
  } catch {
    return [];
  }
}

/** Slugs of starter articles an admin deleted; they must not be re-imported or served from files again. */
export async function getDeletedBlogSlugs(): Promise<Set<string>> {
  try {
    const { prisma } = await import("@/lib/prisma");
    const rows = await prisma.deletedBlogSlug.findMany({ select: { slug: true } });
    return new Set(rows.map((row) => row.slug));
  } catch {
    return new Set();
  }
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  const [dbPosts, deletedSlugs] = await Promise.all([getDbBlogPosts(), getDeletedBlogSlugs()]);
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
