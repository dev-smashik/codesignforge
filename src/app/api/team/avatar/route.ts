import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { getTeamActor, sameOrigin, teamAudit } from "@/lib/team-auth";
import { prisma } from "@/lib/prisma";
import { readLimitedForm } from "@/lib/request-limits";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  const actor = await getTeamActor();
  if (!actor) return NextResponse.json({ error: "Team login required." }, { status: 401 });
  if (Number(request.headers.get("content-length") || 0) > 4_000_000) return NextResponse.json({ error: "Image is too large." }, { status: 413 });
  try {
    const file = (await readLimitedForm(request, 4_000_000)).get("image");
    if (!(file instanceof File) || !file.size || file.size > 3_000_000) throw new Error();
    const bytes = Buffer.from(await file.arrayBuffer());
    const image = sharp(bytes, { limitInputPixels: 20_000_000 });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format ?? "")) throw new Error();
    const data = await image.rotate().resize(400, 400, { fit: "cover" }).webp({ quality: 85 }).toBuffer();
    const id = randomUUID();
    const avatar = `/api/media/images/${id}`;
    await prisma.$transaction([
      prisma.imageAsset.create({ data: { id, fileName: "team-avatar.webp", mimeType: "image/webp", data } }),
      actor.owner
        ? prisma.teamOwnerProfile.upsert({ where: { id: "owner" }, create: { id: "owner", avatar }, update: { avatar } })
        : prisma.teamMember.update({ where: { id: actor.id }, data: { avatar } }),
    ]);
    await teamAudit(actor.id, "profile.avatar.updated");
    return NextResponse.json({ avatar });
  } catch { return NextResponse.json({ error: "Upload a valid JPEG, PNG or WebP under 3 MB." }, { status: 400 }); }
}
