import { NextResponse } from "next/server";
import { z } from "zod";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { auditLog } from "@/lib/audit-log";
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

function databaseFailure(error: unknown, action: "load" | "save") {
  const code = errorCode(error);
  if (code === "P2021") return "The SMTP settings table is missing. Run npm run db:migrate for this deployment, then reload this page.";
  if (code === "P2022") return "The SMTP settings table is out of date. Run npm run db:migrate for this deployment, then reload this page.";
  if (code === "P1010") return "The application database user cannot access the SMTP settings table. Check its database permissions.";
  if (["P1001", "P1002", "P1003", "P1017"].includes(code)) return "The application cannot connect to its database. Check DATABASE_URL for this deployment.";
  return `Could not ${action} email settings${code ? ` (database error ${code})` : ""}. Check the database connection, permissions, and migration status.`;
}

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const settings = await getPublicSmtpSettings();
    return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not load SMTP settings.", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: databaseFailure(error, "load") }, { status: 503 });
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
    auditLog("admin.email-settings.update", { host: settings.host, port: settings.port, username: settings.username });
    return NextResponse.json({ settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Could not save SMTP settings.", error instanceof Error ? error.message : "Unknown error");
    const missingPassword = error instanceof Error && error.message.includes("password");
    const message = missingPassword ? "Enter the SMTP mailbox password before saving settings." : databaseFailure(error, "save");
    return NextResponse.json({ error: message }, { status: missingPassword ? 400 : 503 });
  }
}
