import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can, getTeamActor } from "@/lib/team-auth";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await getTeamActor();
  if (!actor) return new NextResponse(null, { status: 401 });
  const { id } = await params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return new NextResponse(null, { status: 404 });
  const asset = await prisma.teamAsset.findUnique({ where: { id } });
  if (!asset || !(actor.owner || can(actor, asset.resource + ".approve") || (asset.ownerId === actor.id && can(actor, asset.resource + ".read")))) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(asset.data), { headers: { "Content-Type": asset.mimeType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
