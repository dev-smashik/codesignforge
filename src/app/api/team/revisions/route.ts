import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { can, getTeamActor, sameOrigin } from "@/lib/team-auth";
import { TEAM_RESOURCES, mayReviewRevision } from "@/lib/team-permissions";
import { contentHash, invalidateContent, publishRevision, recordFor, validateRecord, WorkflowError } from "@/lib/team-content";
import { readLimitedText } from "@/lib/request-limits";

const resource = z.enum(TEAM_RESOURCES);
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), resource, operation: z.enum(["create", "update", "delete"]), recordId: z.string().max(100).optional(), revisionId: z.string().max(100).optional(), proposed: z.record(z.string(), z.unknown()).default({}) }),
  z.object({ action: z.literal("submit"), id: z.string().min(1) }),
  z.object({ action: z.literal("review"), id: z.string().min(1), version: z.number().int().positive(), decision: z.enum(["approve", "changes", "reject"]), note: z.string().trim().max(2000).default("") }),
  z.object({ action: z.literal("restore"), id: z.string().min(1) }),
]);
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
const json = (v: unknown) => JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue;

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Forbidden.", 403);
  const actor = await getTeamActor();
  if (!actor) return fail("Sign in required.", 401);
  const raw = await readLimitedText(request, 500000).catch(() => null);
  if (raw === null) return fail("Request too large.", 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return fail("Invalid request."); }
  const parsed = input.safeParse(body);
  if (!parsed.success) return fail("Invalid revision fields.");
  const data = parsed.data;
  try {
    if (data.action === "save") {
      if (!can(actor, data.resource + "." + data.operation)) return fail("Permission denied.", 403);
      const existing = data.revisionId ? await prisma.teamRevision.findUnique({ where: { id: data.revisionId } }) : null;
      if (data.revisionId && (!existing || existing.authorId !== actor.id || !["draft", "changes_requested"].includes(existing.status) || existing.resource !== data.resource || existing.operation !== data.operation)) return fail("This draft cannot be edited.", 403);
      const recordId = existing?.recordId ?? (data.operation === "create" ? randomUUID() : data.recordId);
      if (!recordId) return fail("Select a record.");
      const current = await recordFor(data.resource, recordId);
      if (data.operation !== "create" && !current) return fail("Record not found.", 404);
      if (!actor.owner && data.resource === "blogs" && current && current.published !== true) return fail("Record not found.", 404);
      const proposed = data.operation === "delete" ? {} : validateRecord(data.resource, data.proposed);
      // Keep the original base when editing a draft so concurrent changes cannot be overwritten.
      const values = { proposed: json(proposed), status: "draft", reviewerId: null, reviewNote: "", reviewedAt: null };
      const revision = await prisma.$transaction(async (tx) => {
        if (existing) {
          const changed = await tx.teamRevision.updateMany({ where: { id: existing.id, version: existing.version, authorId: actor.id, status: { in: ["draft", "changes_requested"] } }, data: { ...values, version: { increment: 1 } } });
          if (!changed.count) throw new WorkflowError("This draft has already been submitted.", 409);
        }
        const r = existing ? await tx.teamRevision.findUniqueOrThrow({ where: { id: existing.id } })
          : await tx.teamRevision.create({ data: { ...values, resource: data.resource, operation: data.operation, recordId, baseHash: contentHash(current), before: json(current ?? {}), authorId: actor.id } });
        await tx.teamAuditEvent.create({ data: { actorId: actor.id, action: "revision.saved", subject: r.id, detail: json({ version: r.version, proposed }) } });
        return r;
      });
      return NextResponse.json({ revision });
    }
    const revision = await prisma.teamRevision.findUnique({ where: { id: data.id } });
    if (!revision || !TEAM_RESOURCES.includes(revision.resource as typeof TEAM_RESOURCES[number])) return fail("Revision not found.", 404);
    if (data.action === "submit") {
      if (revision.authorId !== actor.id || !can(actor, revision.resource + ".submit") || !can(actor, revision.resource + "." + revision.operation)) return fail("Permission denied.", 403);
      await prisma.$transaction(async tx => {
        const changed = await tx.teamRevision.updateMany({ where: { id: revision.id, version: revision.version, status: "draft" }, data: { status: "pending", version: { increment: 1 } } });
        if (!changed.count) throw new WorkflowError("Only unchanged drafts can be submitted.", 409);
        await tx.teamAuditEvent.create({ data: { actorId: actor.id, action: "revision.submitted", subject: revision.id, detail: { version: revision.version + 1 } } });
      });
    } else if (data.action === "review") {
      if (!can(actor, revision.resource + ".approve")) return fail("Permission denied.", 403);
      if (!mayReviewRevision(actor.id, actor.owner, revision.authorId)) return fail("Another reviewer must approve your changes.", 403);
      if (revision.status !== "pending") return fail("Revision is not pending.", 409);
      if (data.version !== revision.version) return fail("This proposal changed. Reload and review the latest version.", 409);
      if (data.decision !== "approve" && !data.note) return fail("Add a review note.");
      let result: Awaited<ReturnType<typeof publishRevision>> | undefined;
      await prisma.$transaction(async (tx) => {
        const changed = await tx.teamRevision.updateMany({ where: { id: revision.id, version: data.version, status: "pending" }, data: { status: data.decision === "approve" ? "published" : data.decision === "reject" ? "rejected" : "changes_requested", reviewerId: actor.id, reviewNote: data.note, reviewedAt: new Date(), version: { increment: 1 } } });
        if (!changed.count) throw new WorkflowError("Revision already reviewed.", 409);
        if (data.decision === "approve") result = await publishRevision(tx, revision);
        await tx.teamAuditEvent.create({ data: { actorId: actor.id, action: data.decision === "approve" ? "revision.published" : data.decision === "reject" ? "revision.rejected" : "revision.changes_requested", subject: revision.id, detail: { version: data.version, note: data.note } } });
      }, { timeout: 15000 });
      if (result) {
        try { invalidateContent(result); }
        catch { console.error("[workspace] Published content could not be revalidated."); }
      }
    } else {
      if (revision.status !== "published" || !can(actor, revision.resource + ".update") || !can(actor, revision.resource + ".submit")) return fail("Permission denied.", 403);
      const r = revision.resource as typeof TEAM_RESOURCES[number];
      const current = await recordFor(r, revision.recordId);
      const before = revision.before as Record<string, unknown>;
      const operation = Object.keys(before).length ? (current ? "update" : "create") : "delete";
      if (!can(actor, r + "." + operation)) return fail("Permission denied.", 403);
      if (operation === "delete" && !current) return fail("Record already removed.", 409);
      const proposed = operation === "delete" ? {} : validateRecord(r, before);
      const restored = await prisma.$transaction(async tx => {
        const r2 = await tx.teamRevision.create({ data: { resource: r, recordId: revision.recordId, operation, baseHash: contentHash(current), before: json(current ?? {}), proposed: json(proposed), authorId: actor.id, status: "pending" } });
        await tx.teamAuditEvent.create({ data: { actorId: actor.id, action: "revision.restore_requested", subject: r2.id, detail: { sourceRevision: revision.id } } });
        return r2;
      });
      return NextResponse.json({ revision: restored });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof WorkflowError) return fail(error.message, error.status);
    if (error instanceof z.ZodError) return fail("Check the content fields. Title and required content must be filled in.");
    return fail("Could not save the revision. Check for duplicate URLs or try again.", 409);
  }
}
