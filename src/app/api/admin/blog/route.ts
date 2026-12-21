import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit-log";
import { BLOG_TRASH_RETENTION_DAYS, purgeExpiredBlogPosts, purgeExpiredDrafts, slugify, revalidateBlog } from "@/lib/blog-admin";
import { getWebsiteContent } from "@/lib/website-content";
import { normalizeTagList } from "@/lib/site-content";
import { blogPostSchema, blogPostWriteData } from "@/lib/blog-post-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  // Lazy purge: expired autosaved drafts move to the bin, and old bin entries are removed.
  await purgeExpiredDrafts();
  await purgeExpiredBlogPosts();
  const [posts, deleted, content, authors] = await Promise.all([
    prisma.blogPost.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } }),
    prisma.blogPost.findMany({ where: { deletedAt: { not: null } }, orderBy: { deletedAt: "desc" } }),
    getWebsiteContent(),
    prisma.author.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { posts: true } } } }),
  ]);
  // The tag vocabulary is managed on the Blog page; keep post-only tags selectable too.
  const availableTags = Array.from(new Set([
    ...normalizeTagList(content.blogPage.tags),
    ...posts.flatMap((post) => post.tags.split(",").map((tag) => tag.trim()).filter(Boolean)),
  ])).sort();
  return NextResponse.json({ posts, deleted, retentionDays: BLOG_TRASH_RETENTION_DAYS, availableTags, authors });
}

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const raw = await request.text();
  if (raw.length > 1_000_000) return NextResponse.json({ error: "Post exceeds the 1 MB limit." }, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = blogPostSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid post data." }, { status: 400 });
  const slug = slugify(parsed.data.slug?.trim() ? parsed.data.slug : parsed.data.title);
  const existing = await prisma.blogPost.findUnique({ where: { slug } });
  if (existing) return NextResponse.json({ error: `A post with slug "${slug}" already exists.` }, { status: 409 });
  const write = await blogPostWriteData(parsed.data, slug, { draftExpiresAt: null });
  if ("error" in write) return NextResponse.json({ error: write.error }, { status: 400 });
  const post = await prisma.blogPost.create({ data: write.data });
  // Creating a post with a previously deleted slug revives it intentionally.
  await prisma.deletedBlogSlug.deleteMany({ where: { slug } });
  revalidateBlog(slug);
  await auditLog(`[admin] blog post created: ${slug}`);
  return NextResponse.json({ post }, { status: 201 });
}
