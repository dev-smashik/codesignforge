import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSession, passwordIsValid } from "@/lib/admin-auth";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";

const bodySchema = z.object({ password: z.string().min(1).max(256) });

export async function POST(request: Request) {
  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  try {
    let raw: unknown;
    try { raw = await request.json(); } catch { raw = null; }
    const body = bodySchema.safeParse(raw);
    if (!body.success) {
      console.warn(`[admin] failed login attempt ip=${ipAddress} (invalid body)`);
      return NextResponse.json({ error: "The password is incorrect." }, { status: 401 });
    }
    const withinLimit = await checkNotificationRateLimit(ipAddress, 10, "admin-login");
    if (!withinLimit) {
      console.warn(`[admin] login rate-limited ip=${ipAddress}`);
      return NextResponse.json({ error: "Too many login attempts. Please wait a little and try again." }, { status: 429 });
    }
    if (!passwordIsValid(body.data.password)) {
      console.warn(`[admin] failed login attempt ip=${ipAddress}`);
      return NextResponse.json({ error: "The password is incorrect." }, { status: 401 });
    }
    await createAdminSession();
    console.info(`[admin] successful login ip=${ipAddress}`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin login failed.", error);
    return NextResponse.json({ error: "Login is temporarily unavailable. Please try again later." }, { status: 503 });
  }
}
