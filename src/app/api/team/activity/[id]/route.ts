import { NextResponse } from "next/server";
import { getTeamActor } from "@/lib/team-auth";
import { prisma } from "@/lib/prisma";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getTeamActor())?.owner) return NextResponse.json({ error: "Owner access required." }, { status: 403 });
  const { id } = await params;
  const event = await prisma.teamAuditEvent.findUnique({ where: { id }, select: { detail: true } });
  if (!event) return NextResponse.json({ error: "Event not found." }, { status: 404 });
  return NextResponse.json({ detail: event.detail }, { headers: { "Cache-Control": "no-store" } });
}
