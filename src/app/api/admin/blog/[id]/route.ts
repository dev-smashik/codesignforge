import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit-log";
import { slugify, revalidateBlog } from "@/lib/blog-admin";

export const dynamic = "force-dynamic";

const postSchema = z.object({
  slug: z.string().trim().max(120).optional(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(500).default(""),
  tags: z.string().trim().max(300).default(""),
  cover: z.string().trim().max(1000).default(""),
  author: z.string().trim().max(120).default(""),
  authorImage: z.string().trim().max(1000).default(""),
  bodyHtml: z.string().min(10).max(200_000),
  published: z.boolean().default(true),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.blogPost.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  if (current.deletedAt) return NextResponse.json({ error: "Post is in the recycle bin. Restore it first." }, { status: 409 });
  let json: unknown;
  try { json = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid post data." }, { status: 400 });
  const slug = slugify(parsed.data.slug?.trim() ? parsed.data.slug : parsed.data.title);
  if (slug !== current.slug) {
    const clash = await prisma.blogPost.findUnique({ where: { slug } });
    if (clash) return NextResponse.json({ error: `A post with slug "${slug}" already exists.` }, { status: 409 });
  }
  // An explicit save makes the draft permanent, so drop the autosave expiry.
  const post = await prisma.blogPost.update({ where: { id }, data: { ...parsed.data, slug, draftExpiresAt: null } });
  // Editing a post onto a previously deleted slug revives it intentionally.
  if (slug !== current.slug) await prisma.deletedBlogSlug.deleteMany({ where: { slug } });
  revalidateBlog(current.slug);
  if (slug !== current.slug) revalidateBlog(slug);
  await auditLog(`[admin] blog post updated: ${slug}`);
  return NextResponse.json({ post });
}

/** Moves a post to the recycle bin (30-day retention) instead of deleting it outright. */
export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.blogPost.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  if (current.deletedAt) return NextResponse.json({ error: "Post is already in the recycle bin." }, { status: 409 });
  // Tombstone the slug so the starter-article import can't bring it back while it is in the bin.
  await prisma.$transaction([
    prisma.deletedBlogSlug.upsert({ where: { slug: current.slug }, create: { slug: current.slug }, update: {} }),
    prisma.blogPost.update({ where: { id }, data: { deletedAt: new Date() } }),
  ]);
  revalidateBlog(current.slug);
  await auditLog(`[admin] blog post moved to recycle bin: ${current.slug}`);
  return NextResponse.json({ ok: true });
}

const actionSchema = z.object({ action: z.enum(["restore", "purge"]) });

/** Restores a post from the recycle bin, or deletes it permanently. */
export async function PATCH(request: Request, { params }: RouteContext) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.blogPost.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  if (!current.deletedAt) return NextResponse.json({ error: "Post is not in the recycle bin." }, { status: 409 });
  let json: unknown;
  try { json = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = actionSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Unknown action." }, { status: 400 });

  if (parsed.data.action === "restore") {
    await prisma.$transaction([
      prisma.blogPost.update({ where: { id }, data: { deletedAt: null, draftExpiresAt: null } }),
      prisma.deletedBlogSlug.deleteMany({ where: { slug: current.slug } }),
    ]);
    revalidateBlog(current.slug);
    await auditLog(`[admin] blog post restored from recycle bin: ${current.slug}`);
    return NextResponse.json({ ok: true });
  }

  await prisma.$transaction([
    prisma.deletedBlogSlug.upsert({ where: { slug: current.slug }, create: { slug: current.slug }, update: {} }),
    prisma.blogPost.delete({ where: { id } }),
  ]);
  revalidateBlog(current.slug);
  await auditLog(`[admin] blog post permanently deleted: ${current.slug}`);
  return NextResponse.json({ ok: true });
}
