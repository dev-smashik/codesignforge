import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can, getTeamActor } from "@/lib/team-auth";
import { records } from "@/lib/team-content";
import { TEAM_RESOURCES } from "@/lib/team-permissions";

export async function GET() {
  const actor = await getTeamActor();
  if (!actor) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const resources = TEAM_RESOURCES.filter((r) => can(actor, r + ".read"));
  const approvals = TEAM_RESOURCES.filter((r) => can(actor, r + ".approve"));
  const [content, revisions, member, audit] = await Promise.all([
    Promise.all(resources.map(async (r) => [r, await records(r)] as const)),
    prisma.teamRevision.findMany({ where: actor.owner ? {} : { OR: [{ authorId: actor.id }, { resource: { in: approvals }, status: { not: "draft" } }] }, orderBy: { createdAt: "desc" }, take: 250 }),
    actor.owner
      ? prisma.teamOwnerProfile.findUnique({ where: { id: "owner" } }).then(p => ({ name: p?.name || "Main Admin", email: "", bio: p?.bio || "", jobTitle: p?.jobTitle || "", avatar: p?.avatar || "" }))
      : prisma.teamMember.findUnique({ where: { id: actor.id }, select: { name: true, email: true, bio: true, jobTitle: true, avatar: true } }),
    prisma.teamAuditEvent.findMany({ where: actor.owner ? {} : { actorId: actor.id }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  const visible = revisions.filter((r) => actor.owner || r.authorId === actor.id || (can(actor, r.resource + ".approve") && r.status !== "draft"));
  const ids = [...new Set([...visible.flatMap((r) => [r.authorId, r.reviewerId]), ...audit.map((a) => a.actorId)].filter((id): id is string => Boolean(id && id !== "owner")))];
  const members = await prisma.teamMember.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
  const names = Object.fromEntries(members.map((m) => [m.id, m.name || "Team member"]));
  names.owner = "Main Admin";
  return NextResponse.json({ actor, member, content: Object.fromEntries(content), revisions: visible, audit, names }, { headers: { "Cache-Control": "no-store" } });
}
