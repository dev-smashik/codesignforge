import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getWebsiteContent } from "@/lib/website-content";
import { ownerContentAudit } from "@/lib/owner-content-audit";
import { readLimitedText } from "@/lib/request-limits";
import { hasProjectUrlCollision } from "@/lib/project-urls";

const contentSchema = z.record(z.string(), z.unknown());

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const row = await prisma.websiteContent.findUnique({ where: { id: "home" } });
    return NextResponse.json({ content: await getWebsiteContent(), updatedAt: row?.updatedAt ?? null });
  } catch {
    return NextResponse.json({ error: "Database unavailable. Run the website-content migration first." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const expected = request.headers.get("if-match");
  if (!expected) return NextResponse.json({ error: "Reload the editor before saving." }, { status: 428 });
  const raw = await readLimitedText(request, 1_000_000).catch(() => null);
  if (raw === null) return NextResponse.json({ error: "Content exceeds the 1 MB limit." }, { status: 413 });
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 }); }
  const parsed = contentSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Content must be a JSON object." }, { status: 400 });
  const homeCases = parsed.data.caseStudies as { featuredProjectIds?: unknown } | undefined;
  const serviceCases = (parsed.data.servicePage as { caseStudies?: { featuredProjectIds?: unknown } } | undefined)?.caseStudies;
  for (const cases of [homeCases, serviceCases]) {
    const ids = cases?.featuredProjectIds;
    if (ids != null && (!Array.isArray(ids) || ids.length > 3 || ids.some(id => typeof id !== "string" || !id.trim()) || new Set(ids).size !== ids.length)) {
      return NextResponse.json({ error: "Select up to three unique featured projects per section." }, { status: 400 });
    }
  }
  if (parsed.data.brandColors !== undefined) {
    const colors = z.object({ primary: z.string().regex(/^#[\da-f]{6}$/i) }).safeParse(parsed.data.brandColors);
    if (!colors.success) return NextResponse.json({ error: "Enter a valid six-digit primary color." }, { status: 400 });
  }
  const projectsPage = parsed.data.projectsPage as { items?: unknown } | undefined;
  if (projectsPage && hasProjectUrlCollision(projectsPage.items)) {
    return NextResponse.json({ error: "Project IDs and URL slugs must be unique." }, { status: 409 });
  }
  if (parsed.data.bookingUrl !== undefined) {
    if (typeof parsed.data.bookingUrl !== "string") return NextResponse.json({ error: "Booking URL must be a string." }, { status: 400 });
    try {
      const bookingUrl = new URL(parsed.data.bookingUrl);
      if (bookingUrl.protocol !== "https:" || (bookingUrl.hostname !== "cal.com" && !bookingUrl.hostname.endsWith(".cal.com"))) {
        return NextResponse.json({ error: "Use a secure HTTPS link hosted on cal.com." }, { status: 400 });
      }
    } catch {
      return NextResponse.json({ error: "Enter a valid full Cal.com URL." }, { status: 400 });
    }
  }
  const invalidHref = (value: unknown): boolean => {
    if (!value || typeof value !== "object") return false;
    // Block protocol-relative URLs ("//host" or "/\host", which browsers
    // resolve cross-origin) in addition to absolute-scheme allowlisting.
    return Object.entries(value).some(([key, child]) => key === "href" && typeof child === "string" && !/^(\/(?![\/\\])|https?:\/\/|mailto:|tel:|#)/i.test(child) || invalidHref(child));
  };
  if (invalidHref(parsed.data)) return NextResponse.json({ error: "Links must use a page path, # anchor, https, email, or phone link." }, { status: 400 });
  try {
    const row = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "website_content" WHERE id = 'home' FOR UPDATE`;
      const current = await tx.websiteContent.findUnique({ where: { id: "home" } });
      if ((current?.updatedAt.toISOString() ?? "none") !== expected) return null;
      const updated = current
        ? await tx.websiteContent.update({ where: { id: "home" }, data: { content: parsed.data as Prisma.InputJsonValue } })
        : await tx.websiteContent.create({ data: { id: "home", content: parsed.data as Prisma.InputJsonValue } });
      await ownerContentAudit(tx, "site.updated", "home", current?.content ?? null, updated.content);
      return updated;
    });
    if (!row) return NextResponse.json({ error: "Content changed since this editor opened. Copy your edits and reload before saving." }, { status: 409 });
    revalidateTag("site-brand-primary", { expire: 0 });
    revalidatePath("/", "layout");
    revalidatePath("/privacy-policy");
    revalidatePath("/terms-and-conditions");
    revalidatePath("/booking");
    revalidatePath("/projects");
    revalidatePath("/projects/[slug]", "page");
    revalidatePath("/services");
    revalidatePath("/services/[slug]", "page");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/pricing");
    revalidatePath("/sitemap.xml");
    console.info(`[admin] website content updated at ${row.updatedAt.toISOString()}`);
    return NextResponse.json({ ok: true, updatedAt: row.updatedAt });
  } catch {
    return NextResponse.json({ error: "Could not save content. Check database connection and migration." }, { status: 503 });
  }
}
