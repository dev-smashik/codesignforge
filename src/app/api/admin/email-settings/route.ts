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

function errorCode(error: unknown) {
  return error && typeof error === "object" && "code" in error ? String(error.code) : "";
}

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const settings = await getPublicSmtpSettings();
    return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load SMTP settings.", error instanceof Error ? error.message : "Unknown error");
    const missingTable = errorCode(error) === "P2021";
    return NextResponse.json({ error: missingTable ? "The SMTP settings table is missing. Run npm run db:migrate for this deployment, then reload this page." : "Could not load email settings. Check the database connection and migration status." }, { status: 503 });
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
    const missingTable = errorCode(error) === "P2021";
    const message = missingPassword ? error.message : missingTable ? "The SMTP settings table is missing. Run npm run db:migrate for this deployment, then reload this page." : "Could not save email settings. Check the database connection and migration status.";
    return NextResponse.json({ error: message }, { status: missingPassword ? 400 : 503 });
  }
}
