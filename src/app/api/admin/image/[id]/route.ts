import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { auditLog } from "@/lib/audit-log";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Image not found." }, { status: 404 });

  try {
    const src = `/api/media/images/${id}`;
    const deleted = await prisma.$transaction(async (tx) => {
      const asset = await tx.imageAsset.findUnique({ where: { id }, select: { id: true } });
      if (!asset) return false;

      const row = await tx.websiteContent.findUnique({ where: { id: "home" } });
      if (row) {
        let referencesCleared = 0;
        const clearImage = (value: unknown): unknown => {
          if (value === src) {
            referencesCleared += 1;
            return "";
          }
          if (typeof value === "string" && value.includes(src)) {
            const escapedSrc = src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const imageTag = new RegExp(`<img\\b(?=[^>]*\\bsrc\\s*=\\s*(?:\\"${escapedSrc}\\"|'${escapedSrc}'))[^>]*>`, "gi");
            const next = value.replace(imageTag, "");
            if (next !== value) referencesCleared += 1;
            return next;
          }
          if (Array.isArray(value)) return value.map(clearImage);
          if (value && typeof value === "object") {
            return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, clearImage(child)]));
          }
          return value;
        };
        const nextContent = clearImage(row.content);
        if (referencesCleared > 0) {
          await tx.websiteContent.update({
            where: { id: "home" },
            data: { content: nextContent as Prisma.InputJsonValue },
          });
        }
      }

      await tx.imageAsset.delete({ where: { id } });
      return true;
    });

    if (!deleted) return NextResponse.json({ error: "Image not found." }, { status: 404 });
    auditLog("admin.image.delete", { id });
    revalidatePath("/");
    revalidatePath("/projects");
    revalidatePath("/projects/[slug]", "page");
    revalidatePath("/services");
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Could not delete uploaded image.", error);
    return NextResponse.json({ error: "Could not delete the image. Check the database connection." }, { status: 503 });
  }
}
