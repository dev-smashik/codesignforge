import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/blog-admin";

export const dynamic = "force-dynamic";

const AUTOSAVE_RETENTION_DAYS = 30;

const draftSchema = z.object({
  id: z.string().max(64).optional(),
  slug: z.string().trim().max(120).optional(),
  title: z.string().max(200).default(""),
  description: z.string().max(500).default(""),
  tags: z.string().max(300).default(""),
  cover: z.string().max(1000).default(""),
  author: z.string().max(120).default(""),
  authorImage: z.string().max(1000).default(""),
  bodyHtml: z.string().max(200_000).default(""),
});

/**
 * Autosaves an unfinished post as a draft. Creates the row on the first
 * keystroke and keeps updating it afterwards, so leaving the editor never
 * loses the text. Autosaved drafts expire after 30 days.
 */
export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let json: unknown;
  try { json = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = draftSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid draft data." }, { status: 400 });
  const { id, ...data } = parsed.data;
  const draftExpiresAt = new Date(Date.now() + AUTOSAVE_RETENTION_DAYS * 24 * 60 * 60 * 1000);

  if (id) {
    const current = await prisma.blogPost.findUnique({ where: { id } });
    if (!current || current.deletedAt) return NextResponse.json({ error: "Post not found." }, { status: 404 });
    // Never let autosave overwrite a published post - those are saved explicitly.
    if (current.published) return NextResponse.json({ error: "Only drafts are autosaved." }, { status: 409 });
    const post = await prisma.blogPost.update({ where: { id }, data: { ...data, draftExpiresAt } });
    return NextResponse.json({ post });
  }

  const baseSlug = slugify(data.slug?.trim() || data.title.trim() || "untitled draft");
  let slug = baseSlug;
  for (let n = 2; await prisma.blogPost.findUnique({ where: { slug } }); n++) slug = `${baseSlug}-${n}`;
  const post = await prisma.blogPost.create({
    data: { ...data, title: data.title.trim() || "Untitled draft", slug, published: false, draftExpiresAt },
  });
  return NextResponse.json({ post }, { status: 201 });
}
