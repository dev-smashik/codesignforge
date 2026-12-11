import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE = "codesign-admin-session";
const MAX_AGE = 60 * 60 * 12;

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

export async function createAdminSession() {
  const expires = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `admin:${expires}`;
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${signature(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE,
  });
}

function verifyTokenValue(value: string | undefined): { expires: number } | null {
  if (!value) return null;
  const split = value.lastIndexOf(".");
  if (split < 0) return null;
  const payload = value.slice(0, split);
  const supplied = Buffer.from(value.slice(split + 1));
  const expected = Buffer.from(signature(payload));
  const [, expiresText] = payload.split(":");
  const expires = Number(expiresText);
  const valid = payload.startsWith("admin:") && Number.isFinite(expires) && expires > Date.now() / 1000
    && supplied.length === expected.length && timingSafeEqual(supplied, expected);
  return valid ? { expires } : null;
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
      await prisma.revokedAdminToken.deleteMany({ where: { expiresAt: { lt: new Date() } } });
    } catch {
      // Revocation is best-effort here; the cookie is deleted regardless and
      // the token still expires on its own. Failure is retried next logout.
    }
  }
  jar.delete(COOKIE);
}

export async function isAdminSessionValid() {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!verifyTokenValue(value)) return false;
  try {
    const revoked = await prisma.revokedAdminToken.findUnique({ where: { tokenHash: tokenHash(value as string) } });
    return !revoked;
  } catch {
    return false;
  }
}
