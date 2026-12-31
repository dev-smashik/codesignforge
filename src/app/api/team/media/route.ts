import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { can, getTeamActor, sameOrigin, teamAudit } from "@/lib/team-auth";
import { prisma } from "@/lib/prisma";
import { TEAM_RESOURCES } from "@/lib/team-permissions";
import { readLimitedForm } from "@/lib/request-limits";

export async function POST(request: Request) {
  const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
  if (!sameOrigin(request)) return fail("Forbidden.", 403);
  const actor = await getTeamActor();
  if (!actor) return fail("Sign in required.", 401);
  if (Number(request.headers.get("content-length") || 0) > 11_000_000) return fail("Image too large.", 413);
  try {
    const form = await readLimitedForm(request, 11_000_000);
    const resource = String(form.get("resource") ?? "");
    if (!TEAM_RESOURCES.some((r) => r === resource) || !(can(actor, resource + ".create") || can(actor, resource + ".update"))) return fail("Permission denied.", 403);
    const file = form.get("image");
    const artwork = resource === "projects" && form.get("purpose") === "project-artwork";
    const maxBytes = artwork ? 10_000_000 : 3_000_000;
    if (!(file instanceof File) || !file.size || file.size > maxBytes) return fail(`Choose an image under ${artwork ? 10 : 3} MB.`, 400);
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 30_000_000 });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format ?? "")) return fail("Use JPEG, PNG or WebP.", 400);
    const data = await image.rotate().resize({ width: artwork ? 2560 : 2400, height: artwork ? 16000 : 2400, fit: "inside", withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    const id = randomUUID();
    await prisma.teamAsset.create({ data: { id, ownerId: actor.id, resource, mimeType: "image/webp", data } });
    // Only discard old uploads that no saved revision references.
    await prisma.$executeRaw`DELETE FROM "team_assets" AS a
      WHERE a."createdAt" < CURRENT_TIMESTAMP - INTERVAL '30 days'
      AND NOT EXISTS (SELECT 1 FROM "team_revisions" r
        WHERE position('/api/team/assets/' || a.id in r.proposed::text) > 0
           OR position('/api/team/assets/' || a.id in r."before"::text) > 0)`.catch(() => {});
    await teamAudit(actor.id, "media.uploaded", id);
    return NextResponse.json({ url: "/api/team/assets/" + id });
  } catch { return fail("Could not process the image.", 400); }
}
