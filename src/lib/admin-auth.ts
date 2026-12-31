import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { adminTokenHash, isAdminIpBlocked } from "@/lib/admin-login-security";

const COOKIE = "codesign-admin-session";
const MAX_AGE = 60 * 60 * 12; // absolute session cap: 12 hours from login
const IDLE_WINDOW = 60 * 60; // sliding idle timeout: 1 hour without activity

function signature(payload: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function passwordIsValid(password: string) {
  const configured = process.env.ADMIN_PASSWORD;
  if (!configured) throw new Error("ADMIN_PASSWORD is not configured.");
  const a = Buffer.from(password);
  const b = Buffer.from(configured);
  return a.length === b.length && timingSafeEqual(a, b);
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge,
  };
}

export async function createAdminSession() {
  const issued = Math.floor(Date.now() / 1000);
  const expires = Math.min(issued + MAX_AGE, issued + IDLE_WINDOW);
  const payload = `admin:${issued}:${expires}`;
  const token = `${payload}.${signature(payload)}`;
  const jar = await cookies();
  jar.set(COOKIE, token, cookieOptions(expires - issued));
  return token;
}

function verifyTokenValue(value: string | undefined): { issued: number; expires: number } | null {
  if (!value) return null;
  const split = value.lastIndexOf(".");
  if (split < 0) return null;
  const payload = value.slice(0, split);
  const supplied = Buffer.from(value.slice(split + 1));
  const expected = Buffer.from(signature(payload));
  const parts = payload.split(":");
  // v2: admin:<issued>:<expires> — v1 legacy: admin:<expires> (12h from issue)
  const issued = parts.length >= 3 ? Number(parts[1]) : Number(parts[1]) - MAX_AGE;
  const expires = parts.length >= 3 ? Number(parts[2]) : Number(parts[1]);
  const now = Date.now() / 1000;
  const valid = parts[0] === "admin"
    && Number.isFinite(issued) && Number.isFinite(expires)
    && issued <= now + 60 && expires > now && expires <= issued + MAX_AGE
    && supplied.length === expected.length && timingSafeEqual(supplied, expected);
  return valid ? { issued, expires } : null;
}

async function slideSession(verified: { issued: number; expires: number }, token: string) {
  const now = Math.floor(Date.now() / 1000);
  if (verified.expires - now >= IDLE_WINDOW / 2) return;
  const newExpires = Math.min(verified.issued + MAX_AGE, now + IDLE_WINDOW);
  if (newExpires <= verified.expires) return;
  await prisma.adminLoginEvent.updateMany({ where: { tokenHash: adminTokenHash(token), status: "active" }, data: { expiresAt: new Date(newExpires * 1000) } });
  const payload = `admin:${verified.issued}:${newExpires}`;
  try {
    const jar = await cookies();
    jar.set(COOKIE, `${payload}.${signature(payload)}`, cookieOptions(newExpires - now));
  } catch {
    // Setting cookies is not allowed during RSC rendering; the next API
    // request made by the editor will slide the session instead.
  }
}

function tokenHash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export async function destroyAdminSession() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  const verified = value ? verifyTokenValue(value) : null;
  if (value && verified) {
    try {
      await prisma.revokedAdminToken.upsert({
        where: { tokenHash: tokenHash(value) },
        create: { tokenHash: tokenHash(value), expiresAt: new Date(verified.expires * 1000) },
        update: {},
      });
      await prisma.adminLoginEvent.updateMany({ where: { tokenHash: adminTokenHash(value) }, data: { status: "revoked", revokedAt: new Date() } });
      await prisma.revokedAdminToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    } catch {
      // Revocation is best-effort here; the cookie is deleted regardless and
      // the token still expires on its own. Failure is retried next logout.
    }
  }
  jar.delete(COOKIE);
}

export async function isAdminSessionValid() {
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  const verified = verifyTokenValue(value);
  if (!verified) return false;
  try {
    const revoked = await prisma.revokedAdminToken.findUnique({ where: { tokenHash: tokenHash(value as string) } });
    if (revoked) return false;
    const login = await prisma.adminLoginEvent.findUnique({ where: { tokenHash: adminTokenHash(value as string) }, select: { ipAddress: true } });
    if (login && await isAdminIpBlocked(login.ipAddress)) {
      await prisma.$transaction([
        prisma.revokedAdminToken.upsert({ where: { tokenHash: tokenHash(value as string) }, create: { tokenHash: tokenHash(value as string), expiresAt: new Date(verified.expires * 1000) }, update: {} }),
        prisma.adminLoginEvent.updateMany({ where: { ipAddress: login.ipAddress, status: "active" }, data: { status: "revoked", revokedAt: new Date() } }),
      ]);
      jar.delete(COOKIE);
      return false;
    }
    const requestHeaders = await headers();
    const realIp = requestHeaders.get("x-real-ip")?.trim();
    const forwarded = requestHeaders.get("x-forwarded-for")?.split(",").map(part => part.trim()).filter(Boolean).at(-1);
    const currentIp = realIp || forwarded || "unknown";
    if (currentIp !== "unknown" && await isAdminIpBlocked(currentIp)) {
      await prisma.$transaction([
        prisma.revokedAdminToken.upsert({ where: { tokenHash: tokenHash(value as string) }, create: { tokenHash: tokenHash(value as string), expiresAt: new Date(verified.expires * 1000) }, update: {} }),
        prisma.adminLoginEvent.updateMany({ where: { tokenHash: adminTokenHash(value as string) }, data: { status: "revoked", revokedAt: new Date() } }),
      ]);
      jar.delete(COOKIE);
      return false;
    }
    await prisma.adminLoginEvent.updateMany({ where: { tokenHash: adminTokenHash(value as string), status: "active" }, data: { lastSeenAt: new Date() } });
  } catch {
    return false;
  }
  await slideSession(verified, value as string);
  return true;
}

// --- Second-factor pending state -------------------------------------------------
// After a correct password (when TOTP is enabled) login sets this short-lived
// (5 min) signed cookie instead of a full session. /api/admin/verify turns it
// into a full session once a valid TOTP/recovery code is presented.
const PENDING_COOKIE = "codesign-admin-pending";
const PENDING_MAX_AGE = 60 * 5;

export async function createPendingSecondFactor() {
  const expires = Math.floor(Date.now() / 1000) + PENDING_MAX_AGE;
  const payload = `pending:${expires}`;
  const jar = await cookies();
  jar.set(PENDING_COOKIE, `${payload}.${signature(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: PENDING_MAX_AGE,
  });
}

export async function hasValidPendingSecondFactor(): Promise<boolean> {
  const value = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!value) return false;
  const split = value.lastIndexOf(".");
  if (split < 0) return false;
  const payload = value.slice(0, split);
  const supplied = Buffer.from(value.slice(split + 1));
  const expected = Buffer.from(signature(payload));
  const [kind, expiresRaw] = payload.split(":");
  const expires = Number(expiresRaw);
  return (
    kind === "pending"
    && Number.isFinite(expires)
    && expires > Math.floor(Date.now() / 1000)
    && supplied.length === expected.length
    && timingSafeEqual(supplied, expected)
  );
}

export async function clearPendingSecondFactor() {
  const jar = await cookies();
  jar.delete(PENDING_COOKIE);
}
