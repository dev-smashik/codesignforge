import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can, getTeamActor } from "@/lib/team-auth";
import { records } from "@/lib/team-content";
import { TEAM_RESOURCES } from "@/lib/team-permissions";
import type { Prisma } from "@/generated/prisma/client";

const PAGE_SIZE = 50;
export async function GET(request: Request) {
  const actor = await getTeamActor();
  if (!actor) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const url = new URL(request.url);
  const view = url.searchParams.get("view") || "history";
  const cursor = (url.searchParams.get("cursor") || "").slice(0, 100);
  const search = (url.searchParams.get("search") || "").trim().slice(0, 100);
  const resources = TEAM_RESOURCES.filter((r) => can(actor, r + ".read"));
  const approvals = TEAM_RESOURCES.filter((r) => can(actor, r + ".approve"));
  const visible: Prisma.TeamRevisionWhereInput = actor.owner ? {} : { OR: [
    { authorId: actor.id, resource: { in: resources } },
    { resource: { in: approvals }, status: { not: "draft" } },
  ] };
  const pending: Prisma.TeamRevisionWhereInput = { status: "pending", resource: { in: approvals }, ...(actor.owner ? {} : { authorId: { not: actor.id } }) };
  const where: Prisma.TeamRevisionWhereInput = { AND: [
    view === "reviews" ? pending : visible,
    ...(search ? [{ OR: [{ proposed: { path: ["title"], string_contains: search } }, { before: { path: ["title"], string_contains: search } }] }] : []),
  ] };
  const [content, revisions, member, audit, reviewCount] = await Promise.all([
    Promise.all(resources.map(async (r) => {
      const items = await records(r);
      return [r, r === "blogs" && !actor.owner ? items.filter(p => p.published === true) : items] as const;
    })),
    prisma.teamRevision.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PAGE_SIZE + 1, ...(cursor && view !== "activity" ? { cursor: { id: cursor }, skip: 1 } : {}) }),
    actor.owner
      ? prisma.teamOwnerProfile.findUnique({ where: { id: "owner" } }).then(p => ({ name: p?.name || "Main Admin", email: "", bio: p?.bio || "", jobTitle: p?.jobTitle || "", avatar: p?.avatar || "", totpEnabled: false }))
      : prisma.teamMember.findUnique({ where: { id: actor.id }, select: { name: true, email: true, bio: true, jobTitle: true, avatar: true, totpEnabled: true } }),
    prisma.teamAuditEvent.findMany({ where: actor.owner ? {} : { actorId: actor.id }, select: { id: true, actorId: true, action: true, subject: true, createdAt: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: PAGE_SIZE + 1, ...(cursor && view === "activity" ? { cursor: { id: cursor }, skip: 1 } : {}) }),
    prisma.teamRevision.count({ where: pending }),
  ]);
  const revisionPage = revisions.slice(0, PAGE_SIZE);
  const auditPage = audit.slice(0, PAGE_SIZE);
  const ids = [...new Set([...revisionPage.flatMap(r => [r.authorId, r.reviewerId]), ...auditPage.map(a => a.actorId)].filter((id): id is string => Boolean(id && id !== "owner")))];
  const members = await prisma.teamMember.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } });
  const names = Object.fromEntries(members.map(m => [m.id, m.name || "Team member"]));
  names.owner = "Main Admin";
  return NextResponse.json({
    actor, member, content: Object.fromEntries(content), revisions: revisionPage, audit: auditPage, names, reviewCount,
    nextCursor: view === "activity" ? (audit.length > PAGE_SIZE ? auditPage.at(-1)?.id : null) : (revisions.length > PAGE_SIZE ? revisionPage.at(-1)?.id : null),
  }, { headers: { "Cache-Control": "no-store" } });
}
