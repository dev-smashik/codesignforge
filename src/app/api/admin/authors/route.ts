import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit-log";
import { authorSchema, authorSlugFor } from "@/lib/author-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const authors = await prisma.author.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: true } } },
  });
  return NextResponse.json({ authors });
}

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let json: unknown;
  try { json = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = authorSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid author data." }, { status: 400 });

  const slug = authorSlugFor(parsed.data);
  const duplicateName = await prisma.author.findFirst({
    where: { name: { equals: parsed.data.name, mode: "insensitive" } },
    select: { id: true },
  });
  if (duplicateName) return NextResponse.json({ error: "An author with this name already exists." }, { status: 409 });
  const duplicateSlug = await prisma.author.findUnique({ where: { slug }, select: { id: true } });
  if (duplicateSlug) return NextResponse.json({ error: `An author with slug "${slug}" already exists.` }, { status: 409 });

  const author = await prisma.author.create({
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
  await auditLog(`[admin] author created: ${slug}`);
  return NextResponse.json({ author }, { status: 201 });
}
