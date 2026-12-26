import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createTeamSession, getTeamActor, sameOrigin, teamAudit, verifyPassword } from "@/lib/team-auth";
import { encryptTeamTotp, verifyTeamTotp } from "@/lib/team-totp";
import { generateTotpSecret, otpauthUrl } from "@/lib/totp";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";
import { clientIp } from "@/lib/audit-log";
import { readLimitedText } from "@/lib/request-limits";

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setup"), password: z.string().min(1).max(128) }),
  z.object({ action: z.literal("confirm"), password: z.string().min(1).max(128), code: z.string().regex(/^\d{6}$/) }),
]);
export async function POST(request: Request) {
  const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
  if (!sameOrigin(request)) return fail("Forbidden.", 403);
  const actor = await getTeamActor();
  if (!actor || actor.owner) return fail("Team login required.", 401);
  const raw = await readLimitedText(request, 1024).catch(() => null);
  if (raw === null) return fail("Request too large.", 413);
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return fail("Invalid request."); }
  const parsed = input.safeParse(body);
  if (!parsed.success) return fail("Enter your password and a six-digit code when confirming.");
  try {
    if (!await checkNotificationRateLimit(clientIp(request), 15, "team-totp")) return fail("Too many attempts.", 429);
    const member = await prisma.teamMember.findUnique({ where: { id: actor.id } });
    if (!member || member.status !== "active" || !await verifyPassword(parsed.data.password, member.passwordHash)) return fail("Password is incorrect.", 403);
    if (member.totpEnabled) return fail("Authenticator is already enabled.", 409);
    if (parsed.data.action === "setup") {
      const secret = generateTotpSecret();
      const changed = await prisma.teamMember.updateMany({ where: { id: actor.id, status: "active", totpEnabled: false }, data: { totpSecret: encryptTeamTotp(secret) } });
      if (!changed.count) return fail("Account changed. Try again.", 409);
      return NextResponse.json({ secret, uri: otpauthUrl(secret, member.email) }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!verifyTeamTotp(member.totpSecret, parsed.data.code)) return fail("Authenticator code is incorrect.", 403);
    await prisma.$transaction(async tx => {
      const changed = await tx.teamMember.updateMany({ where: { id: actor.id, status: "active", totpEnabled: false, totpSecret: member.totpSecret }, data: { totpEnabled: true } });
      if (!changed.count) throw new Error("Account changed.");
      await tx.teamSession.deleteMany({ where: { memberId: actor.id } });
      await tx.teamAuditEvent.create({ data: { actorId: actor.id, action: "totp.enabled" } });
    });
    await createTeamSession(actor.id, { ...member, totpEnabled: true }, true);
    return NextResponse.json({ ok: true });
  } catch { return fail("Could not update authenticator settings.", 503); }
}
