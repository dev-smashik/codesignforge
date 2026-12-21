import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit-log";
import { authorSchema, authorSlugFor } from "@/lib/author-admin";

export const dynamic = "force-dynamic";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.author.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Author not found." }, { status: 404 });
  let json: unknown;
  try { json = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = authorSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid author data." }, { status: 400 });

  const slug = authorSlugFor(parsed.data);
  const duplicateName = await prisma.author.findFirst({
    where: { id: { not: id }, name: { equals: parsed.data.name, mode: "insensitive" } },
    select: { id: true },
  });
  if (duplicateName) return NextResponse.json({ error: "An author with this name already exists." }, { status: 409 });
  const duplicateSlug = await prisma.author.findFirst({ where: { id: { not: id }, slug }, select: { id: true } });
  if (duplicateSlug) return NextResponse.json({ error: `An author with slug "${slug}" already exists.` }, { status: 409 });

  const author = await prisma.author.update({
    where: { id },
    data: {
      name: parsed.data.name,
      slug,
      role: parsed.data.role,
      bio: parsed.data.bio,
      image: parsed.data.image,
      website: parsed.data.website,
      socials: parsed.data.socials,
    },
  });
  await auditLog(`[admin] author updated: ${slug}`);
  return NextResponse.json({ author });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.author.findUnique({ where: { id }, include: { _count: { select: { posts: true } } } });
  if (!current) return NextResponse.json({ error: "Author not found." }, { status: 404 });
  // Posts keep their content; the relation is cleared (onDelete: SetNull).
  await prisma.author.delete({ where: { id } });
  await auditLog(`[admin] author deleted: ${current.slug} (${current._count.posts} post(s) unlinked)`);
  return NextResponse.json({ ok: true });
}
