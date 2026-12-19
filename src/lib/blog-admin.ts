import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

/** Deleted blog posts stay in the recycle bin for this long before being purged. */
export const BLOG_TRASH_RETENTION_DAYS = 30;

/** Permanently remove posts that have been in the recycle bin longer than the retention window. */
export async function purgeExpiredBlogPosts(): Promise<number> {
  const cutoff = new Date(Date.now() - BLOG_TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const expired = await prisma.blogPost.findMany({
    where: { deletedAt: { lte: cutoff } },
    select: { slug: true },
  });
  if (expired.length === 0) return 0;
  await prisma.$transaction([
    // Keep the slug tombstoned so the starter-article import can't resurrect it.
    prisma.deletedBlogSlug.createMany({ data: expired.map((post) => ({ slug: post.slug })), skipDuplicates: true }),
    prisma.blogPost.deleteMany({ where: { deletedAt: { lte: cutoff } } }),
  ]);
  return expired.length;
}

/** Move autosaved drafts that outlived the retention window to the recycle bin. */
export async function purgeExpiredDrafts(): Promise<number> {
  const now = new Date();
  const expired = await prisma.blogPost.findMany({
    where: { deletedAt: null, draftExpiresAt: { lte: now } },
    select: { id: true, slug: true },
  });
  if (expired.length === 0) return 0;
  await prisma.$transaction([
    prisma.deletedBlogSlug.createMany({ data: expired.map((post) => ({ slug: post.slug })), skipDuplicates: true }),
    prisma.blogPost.updateMany({
      where: { id: { in: expired.map((post) => post.id) } },
      data: { deletedAt: now, draftExpiresAt: null },
    }),
  ]);
  return expired.length;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 120) || "post";
}

export function revalidateBlog(slug?: string) {
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/blog/${slug}`);
}
