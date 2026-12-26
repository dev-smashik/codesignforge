import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { can, getTeamActor, sameOrigin, teamAudit } from "@/lib/team-auth";
import { prisma } from "@/lib/prisma";
import { TEAM_RESOURCES } from "@/lib/team-permissions";

export async function POST(request: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  if (!sameOrigin(request)) return fail("Forbidden.", 403);
  const actor = await getTeamActor();
  if (!actor) return fail("Sign in required.", 401);
  if (Number(request.headers.get("content-length") || 0) > 4_000_000) return fail("Image too large.", 413);
  try {
    const form = await request.formData();
    const resource = String(form.get("resource") ?? "");
    if (!TEAM_RESOURCES.some((r) => r === resource) || !(can(actor, resource + ".create") || can(actor, resource + ".update"))) return fail("Permission denied.", 403);
    const file = form.get("image");
    if (!(file instanceof File) || !file.size || file.size > 3_000_000) return fail("Choose an image under 3 MB.", 400);
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 30_000_000 });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format ?? "")) return fail("Use JPEG, PNG or WebP.", 400);
    const data = await image.rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    const id = randomUUID();
    await prisma.imageAsset.create({ data: { id, fileName: "workspace-image.webp", mimeType: "image/webp", data } });
    await teamAudit(actor.id, "media.uploaded", id);
    return NextResponse.json({ url: "/api/media/images/" + id });
  } catch { return fail("Could not process the image.", 400); }
}
