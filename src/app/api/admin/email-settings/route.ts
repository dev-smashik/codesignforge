import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { getPublicSmtpSettings, saveSmtpSettings } from "@/lib/smtp-settings";

export const runtime = "nodejs";

const settingsSchema = z.object({
  host: z.string().trim().min(1).max(255),
  port: z.coerce.number().int().min(1).max(65535),
  username: z.string().trim().email().max(254),
  fromAddress: z.string().trim().email().max(254),
  password: z.string().max(512).optional().default(""),
});

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const settings = await getPublicSmtpSettings();
    return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load SMTP settings.", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Database unavailable. Apply the latest site migrations first." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (Number(request.headers.get("content-length") ?? 0) > 8_000) return NextResponse.json({ error: "Settings request is too large." }, { status: 413 });

  let raw: unknown;
  try { raw = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body." }, { status: 400 }); }
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid SMTP host, port, username, and sender address." }, { status: 400 });

  try {
    const settings = await saveSmtpSettings(parsed.data);
    return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not save SMTP settings.", error instanceof Error ? error.message : "Unknown error");
    const missingPassword = error instanceof Error && error.message.includes("password");
    return NextResponse.json({ error: missingPassword ? error.message : "Could not save SMTP settings. Check the database and migration." }, { status: missingPassword ? 400 : 503 });
  }
}
