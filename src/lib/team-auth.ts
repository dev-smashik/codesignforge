import "server-only";
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { DEFAULT_TEAM_ROLES, effectiveTeamPermissions } from "@/lib/team-permissions";

const scrypt = promisify(scryptCallback);
const COOKIE = "codesign-team-session";
const SESSION_SECONDS = 60 * 60 * 12;
let lastTokenCleanup = 0;
export type TeamActor = { id: string; owner: boolean; name: string; permissions: string[]; needsAuthenticator?: boolean; totpVerified?: boolean };
export const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(32).toString("base64url");

export async function hashPassword(password: string) {
  if (password.length < 12 || password.length > 128) throw new Error("Use a password between 12 and 128 characters.");
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, 64) as Buffer;
  return `scrypt:${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  if (!stored || password.length > 128) return false;
  const [algorithm, salt, hex] = stored.split(":");
  if (algorithm !== "scrypt" || !/^[a-f0-9]{32}$/.test(salt ?? "") || !/^[a-f0-9]{128}$/.test(hex ?? "")) return false;
  const expected = Buffer.from(hex, "hex");
  const actual = await scrypt(password, salt, 64) as Buffer;
  return timingSafeEqual(actual, expected);
}

export async function ensureTeamRoles() {
  await Promise.all(DEFAULT_TEAM_ROLES.map((role) => prisma.teamRole.upsert({ where: { id: role.id }, create: role, update: {} })));
}

export async function getTeamActor(): Promise<TeamActor | null> {
  const jar = await cookies();
  if (jar.has("codesign-admin-session") && await isAdminSessionValid()) return { id: "owner", owner: true, name: "Main Admin", permissions: [] };
  const token = jar.get(COOKIE)?.value;
  if (!token || !/^[\w-]{43}$/.test(token)) return null;
  const session = await prisma.teamSession.findUnique({ where: { tokenHash: tokenHash(token) }, include: { member: { include: { role: true } } } });
  if (!session || session.expiresAt <= new Date() || session.member.status !== "active" || !session.member.role) return null;
  if (session.member.totpEnabled && !session.totpVerified) return null;
  const permissions = effectiveTeamPermissions(session.member.role.permissions, session.member.totpEnabled && session.totpVerified);
  return { id: session.member.id, owner: false, name: session.member.name || session.member.email, permissions, totpVerified: session.totpVerified,
    needsAuthenticator: !session.member.totpEnabled && effectiveTeamPermissions(session.member.role.permissions, true).some(p => p.endsWith(".approve")) };
}

export function can(actor: TeamActor, permission: string) { return actor.owner || actor.permissions.includes(permission); }

export async function createTeamSession(memberId: string, expected: { passwordHash: string | null; totpSecret: string | null; totpEnabled: boolean }, totpVerified = false) {
  if (Date.now() - lastTokenCleanup > 60_000) {
    lastTokenCleanup = Date.now();
    const now = new Date();
    await Promise.all([
      prisma.teamSession.deleteMany({ where: { expiresAt: { lte: now } } }),
      prisma.teamResetToken.deleteMany({ where: { expiresAt: { lte: now } } }),
    ]).catch(() => { console.warn("[workspace] Expired token cleanup failed."); });
  }
  const token = newToken();
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "team_members" WHERE id = ${memberId} FOR UPDATE`;
    const member = await tx.teamMember.findUnique({ where: { id: memberId } });
    if (!member || member.status !== "active" || member.passwordHash !== expected.passwordHash ||
      member.totpSecret !== expected.totpSecret || member.totpEnabled !== expected.totpEnabled ||
      (member.totpEnabled && !totpVerified)) throw new Error("Account changed. Sign in again.");
    await tx.teamSession.create({ data: { tokenHash: tokenHash(token), memberId, totpVerified, expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000) } });
  });
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_SECONDS });
}

export async function destroyTeamSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await prisma.teamSession.deleteMany({ where: { tokenHash: tokenHash(token) } });
  jar.delete(COOKIE);
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).host === request.headers.get("host"); } catch { return false; }
}

export function teamAudit(actorId: string, action: string, subject = "", detail: Record<string, string> = {}) {
  return prisma.teamAuditEvent.create({ data: { actorId, action, subject, detail } });
}
