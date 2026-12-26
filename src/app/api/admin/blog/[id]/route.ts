import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit-log";
import { slugify, revalidateBlog } from "@/lib/blog-admin";
import { blogPostSchema, blogPostWriteData } from "@/lib/blog-post-admin";
import { ownerContentAudit } from "@/lib/owner-content-audit";
import { readLimitedText } from "@/lib/request-limits";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.blogPost.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Post not found." }, { status: 404 });
  if (current.deletedAt) return NextResponse.json({ error: "Post is in the recycle bin. Restore it first." }, { status: 409 });
  let json: unknown;
  try { json = JSON.parse(await readLimitedText(request, 1_000_000)); } catch { return NextResponse.json({ error: "Invalid or oversized JSON body." }, { status: 400 }); }
  const parsed = blogPostSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid post data." }, { status: 400 });
  const slug = slugify(parsed.data.slug?.trim() ? parsed.data.slug : parsed.data.title);
  if (slug !== current.slug) {
    const clash = await prisma.blogPost.findUnique({ where: { slug } });
    if (clash) return NextResponse.json({ error: `A post with slug "${slug}" already exists.` }, { status: 409 });
  }
  // An explicit save makes the draft permanent, so drop the autosave expiry.
  const write = await blogPostWriteData(parsed.data, slug, { draftExpiresAt: null });
  if ("error" in write) return NextResponse.json({ error: write.error }, { status: 400 });
  const post = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "blog_posts" WHERE id = ${id} FOR UPDATE`;
    const before = await tx.blogPost.findUniqueOrThrow({ where: { id } });
    const updated = await tx.blogPost.update({ where: { id }, data: write.data });
    if (slug !== before.slug) await tx.deletedBlogSlug.deleteMany({ where: { slug } });
    await ownerContentAudit(tx, "blog.updated", id, before, updated);
    return updated;
  });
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
  await prisma.$transaction(async tx => {
    const updated = await tx.blogPost.update({ where: { id }, data: { deletedAt: new Date() } });
    await tx.deletedBlogSlug.upsert({ where: { slug: current.slug }, create: { slug: current.slug }, update: {} });
    await ownerContentAudit(tx, "blog.deleted", id, current, updated);
  });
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
    await prisma.$transaction(async tx => {
      const restored = await tx.blogPost.update({ where: { id }, data: { deletedAt: null, draftExpiresAt: null } });
      await tx.deletedBlogSlug.deleteMany({ where: { slug: current.slug } });
      await ownerContentAudit(tx, "blog.restored", id, current, restored);
    });
    revalidateBlog(current.slug);
    await auditLog(`[admin] blog post restored from recycle bin: ${current.slug}`);
    return NextResponse.json({ ok: true });
  }

  await prisma.$transaction(async tx => {
    await tx.deletedBlogSlug.upsert({ where: { slug: current.slug }, create: { slug: current.slug }, update: {} });
    await tx.blogPost.delete({ where: { id } });
    await ownerContentAudit(tx, "blog.purged", id, current, null);
  });
  revalidateBlog(current.slug);
  await auditLog(`[admin] blog post permanently deleted: ${current.slug}`);
  return NextResponse.json({ ok: true });
}
