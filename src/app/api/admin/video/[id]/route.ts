import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { auditLog } from "@/lib/audit-log";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  try {
    const videoSrc = `/api/media/videos/${id}`;
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.websiteContent.findUnique({ where: { id: "home" } });
      const content = current?.content as { video?: { src?: string } } | undefined;
      const isPublished = content?.video?.src === videoSrc;

      if (isPublished && current) {
        const nextContent = structuredClone(current.content) as Record<string, unknown>;
        const video = nextContent.video as Record<string, unknown>;
        video.src = "";
        await tx.websiteContent.update({
          where: { id: "home" },
          data: { content: nextContent as Prisma.InputJsonValue },
        });
      }

      await tx.videoAsset.deleteMany({ where: { id } });
      return { unpublished: isPublished };
    });
    revalidatePath("/");
    auditLog("admin.video.delete", { id, unpublished: result.unpublished });
    return NextResponse.json({ ok: true, unpublished: result.unpublished });
  } catch {
    return NextResponse.json({ error: "Could not remove the unused video." }, { status: 503 });
  }
}
