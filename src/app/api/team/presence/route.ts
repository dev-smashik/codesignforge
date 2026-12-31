import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getTeamActor } from "@/lib/team-auth";
import { PRESENCE_IDLE_MS, summarizePresence } from "@/lib/workspace-presence";

const heartbeat = z.object({ tabId: z.string().regex(/^[a-zA-Z0-9-]{8,80}$/), visible: z.boolean(), idleFor: z.number().finite().min(0).max(86_400_000), leave: z.boolean().optional() });

export async function POST(request: Request) {
  const actor = await getTeamActor();
  if (!actor) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const parsed = heartbeat.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid presence update." }, { status: 400 });
  const { tabId, visible, idleFor, leave } = parsed.data;
  const now = new Date();
  const lastActiveAt = new Date(now.getTime() - idleFor);
  const lastSeenAt = leave ? new Date(0) : now;
  await prisma.workspacePresence.upsert({ where: { memberId_tabId: { memberId: actor.id, tabId } },
    create: { memberId: actor.id, tabId, visible: visible && !leave, lastSeenAt, lastActiveAt },
    update: { visible: visible && !leave, lastSeenAt, lastActiveAt },
  });
  if (!leave && Math.random() < 0.01) {
    await prisma.workspacePresence.deleteMany({ where: { memberId: actor.id, lastSeenAt: { lt: new Date(now.getTime() - 30 * 86_400_000) }, tabId: { not: tabId } } });
  }
  return new Response(null, { status: 204 });
}

export async function GET() {
  const actor = await getTeamActor();
  if (!actor) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const members = actor.owner ? await prisma.teamMember.findMany({ where: { status: "active" }, select: { id: true } }) : [];
  const ids = actor.owner ? ["owner", ...members.map(member => member.id)] : [actor.id];
  const tabs = await prisma.workspacePresence.findMany({ where: { memberId: { in: ids } } });
  const now = Date.now();
  const presence = Object.fromEntries(ids.map(id => [id, summarizePresence(tabs.filter(tab => tab.memberId === id), now)]));
  return NextResponse.json({ presence }, { headers: { "Cache-Control": "no-store" } });
}
