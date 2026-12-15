import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSession, createPendingSecondFactor, passwordIsValid } from "@/lib/admin-auth";
import { isTotpEnabled } from "@/lib/admin-2fa";
import { clientIp } from "@/lib/audit-log";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";

const bodySchema = z.object({ password: z.string().min(1).max(256) });

export async function POST(request: Request) {
  const ipAddress = clientIp(request);
  try {
    let raw: unknown;
    try { raw = await request.json(); } catch { raw = null; }
    const body = bodySchema.safeParse(raw);
    if (!body.success) {
      console.warn(`[admin] failed login attempt ip=${ipAddress} (invalid body)`);
      return NextResponse.json({ error: "The password is incorrect." }, { status: 401 });
    }
    const withinLimit = await checkNotificationRateLimit(ipAddress, 10, "admin-login");
    const withinGlobalLimit = withinLimit
      ? await checkNotificationRateLimit("global", 100, "admin-login-global")
      : false;
    if (!withinLimit || !withinGlobalLimit) {
      console.warn(`[admin] login rate-limited ip=${ipAddress} global=${!withinGlobalLimit}`);
      return NextResponse.json({ error: "Too many login attempts. Please wait a little and try again." }, { status: 429 });
    }
    if (!passwordIsValid(body.data.password)) {
      console.warn(`[admin] failed login attempt ip=${ipAddress}`);
      return NextResponse.json({ error: "The password is incorrect." }, { status: 401 });
    }
    // Second factor: with TOTP enabled, a correct password alone only earns
    // a short-lived pending cookie; /api/admin/verify issues the session.
    if (await isTotpEnabled()) {
      await createPendingSecondFactor();
      console.info(`[admin] password accepted, awaiting second factor ip=${ipAddress}`);
      return NextResponse.json({ ok: true, requiresTotp: true });
    }
    await createAdminSession();
    console.info(`[admin] successful login ip=${ipAddress}`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin login failed.", error);
    return NextResponse.json({ error: "Login is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
