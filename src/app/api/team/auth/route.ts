import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { clientIp } from "@/lib/audit-log";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";
import { createTeamSession, destroyTeamSession, getTeamActor, hashPassword, newToken, sameOrigin, teamAudit, tokenHash, verifyPassword } from "@/lib/team-auth";
import { sendTeamLink } from "@/lib/team-mail";

const email = z.string().trim().email().max(254).transform((v) => v.toLowerCase());
const password = z.string().min(12).max(128);
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("login"), email, password: z.string().min(1).max(128) }),
  z.object({ action: z.literal("activate"), token: z.string().min(32).max(100), password, name: z.string().trim().min(1).max(100) }),
  z.object({ action: z.literal("forgot"), email }),
  z.object({ action: z.literal("reset"), token: z.string().min(32).max(100), password }),
  z.object({ action: z.literal("logout") }),
  z.object({ action: z.literal("profile"), name: z.string().trim().min(1).max(100), bio: z.string().trim().max(1000), jobTitle: z.string().trim().max(100) }),
  z.object({ action: z.literal("password"), currentPassword: z.string().min(1).max(128), password }),
]);
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Forbidden.", 403);
  const raw = await request.text();
  if (raw.length > 4096) return fail("Request too large.", 413);
  let json: unknown;
  try { json = JSON.parse(raw); } catch { return fail("Invalid request."); }
  const parsed = input.safeParse(json);
  if (!parsed.success) return fail("Check the fields. Passwords must contain 12–128 characters.");
  const data = parsed.data;
  try {
    if (["login", "forgot", "activate", "reset"].includes(data.action)) {
      const limit = await checkNotificationRateLimit(clientIp(request), 20, "team-auth");
      if (!limit) return fail("Too many attempts. Try again later.", 429);
    }
    if (data.action === "login") {
      const member = await prisma.teamMember.findUnique({ where: { email: data.email } });
      const valid = await verifyPassword(data.password, member?.passwordHash ?? null);
      if (!member || member.status !== "active" || !valid) return fail("Email or password is incorrect.", 401);
      await createTeamSession(member.id);
      await prisma.teamMember.update({ where: { id: member.id }, data: { lastLoginAt: new Date() } });
      await teamAudit(member.id, "login");
    } else if (data.action === "activate") {
      const passwordHash = await hashPassword(data.password);
      const member = await prisma.teamMember.findFirst({ where: { invitationHash: tokenHash(data.token), invitationExpires: { gt: new Date() }, status: "invited" } });
      if (!member) return fail("This invitation has expired or was already used.");
      const updated = await prisma.teamMember.updateMany({ where: { id: member.id, invitationHash: tokenHash(data.token), invitationExpires: { gt: new Date() }, status: "invited" }, data: { passwordHash, name: data.name, status: "active", invitationHash: null, invitationExpires: null } });
      if (updated.count !== 1) return fail("This invitation has expired or was already used.");
      await createTeamSession(member.id);
      await teamAudit(member.id, "invitation.accepted");
    } else if (data.action === "forgot") {
      const member = await prisma.teamMember.findUnique({ where: { email: data.email } });
      if (member?.status === "active") {
        const token = newToken();
        await prisma.$transaction([
          prisma.teamResetToken.deleteMany({ where: { memberId: member.id } }),
          prisma.teamResetToken.create({ data: { tokenHash: tokenHash(token), memberId: member.id, expiresAt: new Date(Date.now() + 30 * 60_000) } }),
        ]);
        try { await sendTeamLink(member.email, token, "reset"); } catch { await prisma.teamResetToken.deleteMany({ where: { tokenHash: tokenHash(token) } }); }
      }
      return NextResponse.json({ ok: true, message: "If the account exists, a reset link has been sent." });
    } else if (data.action === "reset") {
      const hash = tokenHash(data.token);
      const passwordHash = await hashPassword(data.password);
      await prisma.$transaction(async (tx) => {
        const reset = await tx.teamResetToken.findUnique({ where: { tokenHash: hash }, include: { member: true } });
        if (!reset || reset.expiresAt <= new Date() || reset.member.status !== "active") throw new Error("Invalid reset link.");
        const consumed = await tx.teamResetToken.deleteMany({ where: { tokenHash: hash, expiresAt: { gt: new Date() } } });
        if (consumed.count !== 1) throw new Error("Invalid reset link.");
        await tx.teamMember.update({ where: { id: reset.memberId }, data: { passwordHash } });
        await tx.teamSession.deleteMany({ where: { memberId: reset.memberId } });
        await tx.teamResetToken.deleteMany({ where: { memberId: reset.memberId } });
        await tx.teamAuditEvent.create({ data: { actorId: reset.memberId, action: "password.reset" } });
      });
    } else if (data.action === "logout") {
      await destroyTeamSession();
    } else {
      const actor = await getTeamActor();
      if (!actor) return fail("Sign in required.", 401);
      if (data.action === "profile") {
        if (actor.owner) await prisma.teamOwnerProfile.upsert({ where: { id: "owner" }, create: { id: "owner", name: data.name, bio: data.bio, jobTitle: data.jobTitle }, update: { name: data.name, bio: data.bio, jobTitle: data.jobTitle } });
        else await prisma.teamMember.update({ where: { id: actor.id }, data: { name: data.name, bio: data.bio, jobTitle: data.jobTitle } });
        await teamAudit(actor.id, "profile.updated");
      } else {
        if (actor.owner) return fail("Change the main admin password in the server configuration.", 403);
        const member = await prisma.teamMember.findUnique({ where: { id: actor.id } });
        if (!member || !(await verifyPassword(data.currentPassword, member.passwordHash))) return fail("Current password is incorrect.", 403);
        const passwordHash = await hashPassword(data.password);
        await prisma.$transaction([
          prisma.teamMember.update({ where: { id: actor.id }, data: { passwordHash } }),
          prisma.teamSession.deleteMany({ where: { memberId: actor.id } }),
          prisma.teamResetToken.deleteMany({ where: { memberId: actor.id } }),
        ]);
        await createTeamSession(actor.id);
        await teamAudit(actor.id, "password.changed");
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof Error && error.message === "Invalid reset link.") return fail("This reset link has expired or was already used.");
    return fail("The workspace is temporarily unavailable.", 503);
  }
}
