import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSession, passwordIsValid } from "@/lib/admin-auth";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";

const bodySchema = z.object({ password: z.string().min(1).max(256) });

export async function POST(request: Request) {
  try {
    const body = bodySchema.safeParse(await request.json());
    if (!body.success) {
      return NextResponse.json({ error: "The password is incorrect." }, { status: 401 });
    }
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const withinLimit = await checkNotificationRateLimit(ipAddress, 10, "admin-login");
    if (!withinLimit) {
      return NextResponse.json({ error: "Too many login attempts. Please wait a little and try again." }, { status: 429 });
    }
    if (!passwordIsValid(body.data.password)) {
      return NextResponse.json({ error: "The password is incorrect." }, { status: 401 });
    }
    await createAdminSession();
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin login is not configured correctly.", error);
    const message = "Admin login is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
