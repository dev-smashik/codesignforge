import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSession, passwordIsValid } from "@/lib/admin-auth";

const bodySchema = z.object({ password: z.string().min(1).max(256) });

export async function POST(request: Request) {
  try {
    const body = bodySchema.safeParse(await request.json());
    if (!body.success || !passwordIsValid(body.data.password)) {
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
