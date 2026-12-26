import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ensureTeamRoles, getTeamActor, newToken, sameOrigin, teamAudit, tokenHash } from "@/lib/team-auth";
import { TEAM_PERMISSIONS, validPermissions } from "@/lib/team-permissions";
import { sendTeamLink } from "@/lib/team-mail";
import { readLimitedText } from "@/lib/request-limits";

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("invite"), email: z.string().trim().email().max(254).transform((s) => s.toLowerCase()), roleId: z.string().min(1).max(64) }),
  z.object({ action: z.literal("member"), id: z.string().min(1), roleId: z.string().min(1), status: z.enum(["active", "suspended", "invited"]) }),
  z.object({ action: z.literal("role"), id: z.string().optional(), name: z.string().trim().min(2).max(60), permissions: z.array(z.string()).max(TEAM_PERMISSIONS.length) }),
  z.object({ action: z.literal("deleteRole"), id: z.string().min(1) }),
  z.object({ action: z.literal("reset"), id: z.string().min(1) }),
  z.object({ action: z.literal("revoke"), id: z.string().min(1) }),
  z.object({ action: z.literal("resetTotp"), id: z.string().min(1) }),
]);
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET() {
  const actor = await getTeamActor();
  if (!actor?.owner) return fail("Owner access required.", 403);
  await ensureTeamRoles();
  const [members, roles] = await Promise.all([
    prisma.teamMember.findMany({ select: { id: true, email: true, name: true, bio: true, jobTitle: true, avatar: true, status: true, roleId: true, totpEnabled: true, lastLoginAt: true, invitationExpires: true }, orderBy: { createdAt: "desc" } }),
    prisma.teamRole.findMany({ orderBy: { name: "asc" } }),
  ]);
  return NextResponse.json({ members, roles, permissions: TEAM_PERMISSIONS });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Forbidden.", 403);
  const actor = await getTeamActor();
  if (!actor?.owner) return fail("Owner access required.", 403);
  const raw = await readLimitedText(request, 8192).catch(() => null);
  if (raw === null) return fail("Request too large.", 413);
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return fail("Invalid request."); }
  const parsed = input.safeParse(json);
  if (!parsed.success) return fail("Invalid fields.");
  const data = parsed.data;
  try {
    await ensureTeamRoles();
    if (data.action === "invite") {
      if (!await prisma.teamRole.findUnique({ where: { id: data.roleId } })) return fail("Role not found.");
      const existing = await prisma.teamMember.findUnique({ where: { email: data.email } });
      if (existing && existing.status !== "invited") return fail("This account already exists.", 409);
      const token = newToken();
      const values = { roleId: data.roleId, invitationHash: tokenHash(token), invitationExpires: new Date(Date.now() + 86400_000) };
      const member = existing
        ? await prisma.teamMember.update({ where: { id: existing.id }, data: values })
        : await prisma.teamMember.create({ data: { email: data.email, ...values } });
      try { await sendTeamLink(member.email, token, "activate"); }
      catch {
        await prisma.teamMember.updateMany({ where: { id: member.id, invitationHash: values.invitationHash }, data: {
          invitationHash: existing?.invitationHash ?? null, invitationExpires: existing?.invitationExpires ?? null,
          roleId: existing?.roleId ?? data.roleId
        } });
        return fail("Email could not be sent. Check SMTP settings and resend the invitation.", 503);
      }
      await teamAudit(actor.id, "invitation.sent", member.id);
    } else if (data.action === "role") {
      const permissions = validPermissions(data.permissions);
      if (data.permissions.some(p => !TEAM_PERMISSIONS.includes(p))) return fail("Unknown permission.");
      if (data.id) await prisma.teamRole.update({ where: { id: data.id }, data: { name: data.name, permissions } });
      else await prisma.teamRole.create({ data: { name: data.name, permissions } });
      await teamAudit(actor.id, "role.saved", data.id ?? data.name);
    } else if (data.action === "deleteRole") {
      const count = await prisma.teamMember.count({ where: { roleId: data.id } });
      if (count) return fail("Reassign members before deleting this role.", 409);
      if (data.id.startsWith("role-")) return fail("Default roles cannot be deleted.");
      await prisma.teamRole.delete({ where: { id: data.id } });
      await teamAudit(actor.id, "role.deleted", data.id);
    } else if (data.action === "member") {
      if (!await prisma.teamRole.findUnique({ where: { id: data.roleId } })) return fail("Role not found.");
      const member = await prisma.teamMember.findUnique({ where: { id: data.id } });
      if (!member || (data.status === "active" && !member.passwordHash) || (data.status === "invited" && member.passwordHash)) return fail("Invalid account status.");
      await prisma.$transaction([
        prisma.teamMember.update({ where: { id: data.id }, data: { roleId: data.roleId, status: data.status, ...(data.status === "suspended" ? { invitationHash: null, invitationExpires: null } : {}) } }),
        prisma.teamSession.deleteMany({ where: { memberId: data.id } }),
        prisma.teamAuditEvent.create({ data: { actorId: actor.id, action: "member.updated", subject: data.id } }),
      ]);
    } else if (data.action === "revoke") {
      await prisma.teamSession.deleteMany({ where: { memberId: data.id } });
      await teamAudit(actor.id, "sessions.revoked", data.id);
    } else if (data.action === "resetTotp") {
      const changed = await prisma.teamMember.findUnique({ where: { id: data.id }, select: { id: true } });
      if (!changed) return fail("Member not found.", 404);
      await prisma.$transaction([
        prisma.teamMember.update({ where: { id: data.id }, data: { totpSecret: null, totpEnabled: false } }),
        prisma.teamSession.deleteMany({ where: { memberId: data.id } }),
        prisma.teamAuditEvent.create({ data: { actorId: actor.id, action: "totp.reset", subject: data.id } }),
      ]);
    } else if (data.action === "reset") {
      const member = await prisma.teamMember.findUnique({ where: { id: data.id } });
      if (!member || member.status !== "active") return fail("Active member not found.");
      const token = newToken();
      await prisma.teamResetToken.create({ data: { tokenHash: tokenHash(token), memberId: member.id, expiresAt: new Date(Date.now() + 1800_000) } });
      try { await sendTeamLink(member.email, token, "reset"); }
      catch { await prisma.teamResetToken.deleteMany({ where: { tokenHash: tokenHash(token) } }); return fail("Could not send reset email.", 503); }
      await teamAudit(actor.id, "password.reset.sent", member.id);
    }
    return NextResponse.json({ ok: true });
  } catch { return fail("Could not update the team. Check for duplicate names or accounts.", 409); }
}
