import { NextResponse } from "next/server";
import { z } from "zod";
import { clearPendingSecondFactor, createAdminSession, hasValidPendingSecondFactor } from "@/lib/admin-auth";
import { verifySecondFactor } from "@/lib/admin-2fa";
import { clientIp } from "@/lib/audit-log";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";
import { isAdminIpBlocked, recordAdminLoginAttempt, registerAdminLogin } from "@/lib/admin-login-security";

export const dynamic = "force-dynamic";

const bodySchema = z.object({ code: z.string().trim().min(4).max(64) });

export async function POST(request: Request) {
  const ipAddress = clientIp(request);
  try {
    if (await isAdminIpBlocked(ipAddress)) {
      await recordAdminLoginAttempt(request, "blocked");
      return NextResponse.json({ error: "Sign-in is unavailable from this network." }, { status: 403 });
    }
    if (!(await hasValidPendingSecondFactor())) {
      return NextResponse.json({ error: "Verification expired. Please sign in again." }, { status: 401 });
    }
    let raw: unknown;
    try { raw = await request.json(); } catch { raw = null; }
    const body = bodySchema.safeParse(raw);
    if (!body.success) {
      return NextResponse.json({ error: "Enter the 6-digit code from your authenticator app." }, { status: 400 });
    }
    const withinLimit = await checkNotificationRateLimit(ipAddress, 10, "admin-verify");
    const withinGlobalLimit = withinLimit
      ? await checkNotificationRateLimit("global", 100, "admin-verify-global")
      : false;
    if (!withinLimit || !withinGlobalLimit) {
      return NextResponse.json({ error: "Too many attempts. Please wait a little and try again." }, { status: 429 });
    }
    if (!(await verifySecondFactor(body.data.code))) {
      await recordAdminLoginAttempt(request, "failed");
      console.warn(`[admin] failed second factor ip=${ipAddress}`);
      return NextResponse.json({ error: "That code is not correct. Please try again." }, { status: 401 });
    }
    const token = await createAdminSession();
    await registerAdminLogin(request, token);
    await clearPendingSecondFactor();
    console.info(`[admin] second factor accepted ip=${ipAddress}`);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Verification is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
