import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { auditLog } from "@/lib/audit-log";
import { revalidateBlog } from "@/lib/blog-admin";
import { getDeletedBlogSlugs, getFileBlogPosts } from "@/lib/blog";

/** One-time import: copies the file-based starter articles (src/content/blog) into the database so they become editable in admin. */
export async function POST() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [filePosts, deletedSlugs] = await Promise.all([getFileBlogPosts(), getDeletedBlogSlugs()]);
  let created = 0;
  let skipped = 0;
  for (const post of filePosts) {
    // Never resurrect an article the admin deleted.
    if (deletedSlugs.has(post.slug)) { skipped++; continue; }
    const existing = await prisma.blogPost.findUnique({ where: { slug: post.slug } });
    if (existing) continue;
    await prisma.blogPost.create({
      data: {
        slug: post.slug,
        title: post.title,
        description: post.description,
        tags: post.tags.join(", "),
        cover: post.cover ?? "",
        author: post.author ?? "",
        authorImage: post.authorImage ?? "",
        bodyHtml: post.bodyHtml,
        published: true,
      },
    });
    created++;
    revalidateBlog(post.slug);
  }
  await auditLog(`[admin] blog seed imported ${created} post(s), skipped ${skipped} deleted`);
  return NextResponse.json({ ok: true, created, skipped });
}
