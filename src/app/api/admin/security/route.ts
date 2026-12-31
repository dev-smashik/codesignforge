import { NextResponse } from "next/server";
import { isIP } from "node:net";
import { z } from "zod";
import { cookies } from "next/headers";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { adminTokenHash } from "@/lib/admin-login-security";

export const dynamic = "force-dynamic";
const mutation = z.discriminatedUnion("action", [
  z.object({ action: z.literal("settings"), notifyOnLogin: z.boolean(), notificationEmail: z.string().email().max(254) }),
  z.object({ action: z.literal("block"), ipAddress: z.string().trim().min(2).max(45), note: z.string().trim().max(200).default("") }),
  z.object({ action: z.literal("unblock"), ipAddress: z.string().trim().min(2).max(45) }),
  z.object({ action: z.literal("revoke"), id: z.string().min(1).max(40) }),
  z.object({ action: z.literal("revoke-others") }),
]);

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.adminLoginEvent.updateMany({ where: { status: "active", expiresAt: { lt: new Date() } }, data: { status: "expired" } });
  const [settings, events, blockedIps] = await Promise.all([
    prisma.adminSecuritySetting.findUnique({ where: { id: "primary" } }),
    prisma.adminLoginEvent.findMany({ where: { status: { in: ["active", "failed", "blocked"] } }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.adminBlockedIp.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  const currentToken = (await cookies()).get("codesign-admin-session")?.value || "";
  return NextResponse.json({ settings: settings || { notifyOnLogin: false, notificationEmail: "hello@codesignforge.com" }, events, blockedIps,
    currentSessionId: currentToken ? adminTokenHash(currentToken) : "" }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = mutation.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter valid security settings or an IP address." }, { status: 400 });
  const action = parsed.data;
  try {
    if (action.action === "settings") await prisma.adminSecuritySetting.upsert({ where: { id: "primary" }, create: { id: "primary", notifyOnLogin: action.notifyOnLogin, notificationEmail: action.notificationEmail }, update: { notifyOnLogin: action.notifyOnLogin, notificationEmail: action.notificationEmail } });
    if (action.action === "block") {
      if (!isIP(action.ipAddress)) return NextResponse.json({ error: "Enter a valid IPv4 or IPv6 address." }, { status: 400 });
      const active = await prisma.adminLoginEvent.findMany({ where: { ipAddress: action.ipAddress, status: "active", tokenHash: { not: null } }, select: { tokenHash: true } });
      const tokens = active.flatMap(item => item.tokenHash ? [item.tokenHash] : []);
      const expiresAt = new Date(Date.now() + 12 * 60 * 60_000);
      await prisma.$transaction([
        prisma.adminBlockedIp.upsert({ where: { ipAddress: action.ipAddress }, create: { ipAddress: action.ipAddress, note: action.note }, update: { note: action.note } }),
        ...(tokens.length ? [
          prisma.revokedAdminToken.createMany({ data: tokens.map(tokenHash => ({ tokenHash, expiresAt })), skipDuplicates: true }),
          prisma.adminLoginEvent.updateMany({ where: { tokenHash: { in: tokens }, status: "active" }, data: { status: "revoked", revokedAt: new Date() } }),
        ] : []),
      ]);
    }
    if (action.action === "unblock") await prisma.adminBlockedIp.deleteMany({ where: { ipAddress: action.ipAddress } });
    if (action.action === "revoke") {
      const event = await prisma.adminLoginEvent.findUnique({ where: { id: action.id } });
      if (!event || event.status !== "active" || !event.tokenHash) return NextResponse.json({ error: "That session is already closed." }, { status: 404 });
      const current = (await cookies()).get("codesign-admin-session")?.value || "";
      if (event.tokenHash === adminTokenHash(current)) return NextResponse.json({ error: "Use Sign out to close your current session." }, { status: 400 });
      const expiresAt = new Date(Date.now() + 12 * 60 * 60_000);
      await prisma.$transaction([
        prisma.revokedAdminToken.upsert({ where: { tokenHash: event.tokenHash }, create: { tokenHash: event.tokenHash, expiresAt }, update: { expiresAt } }),
        prisma.adminLoginEvent.update({ where: { id: event.id }, data: { status: "revoked", revokedAt: new Date() } }),
      ]);
    }
    if (action.action === "revoke-others") {
      const current = (await cookies()).get("codesign-admin-session")?.value || "";
      const currentHash = current ? adminTokenHash(current) : "";
      const active = await prisma.adminLoginEvent.findMany({ where: { status: "active", tokenHash: { not: currentHash } }, select: { tokenHash: true } });
      const tokens = active.flatMap(item => item.tokenHash ? [item.tokenHash] : []);
      const expiresAt = new Date(Date.now() + 12 * 60 * 60_000);
      if (tokens.length) await prisma.$transaction([
        prisma.revokedAdminToken.createMany({ data: tokens.map(tokenHash => ({ tokenHash, expiresAt })), skipDuplicates: true }),
        prisma.adminLoginEvent.updateMany({ where: { tokenHash: { in: tokens }, status: "active" }, data: { status: "revoked", revokedAt: new Date() } }),
      ]);
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin security update failed.", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Could not update admin security settings. Check database migration status." }, { status: 503 });
  }
}
