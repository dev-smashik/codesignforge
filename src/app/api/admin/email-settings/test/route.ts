import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { getSmtpSettings, sendSmtpMail } from "@/lib/smtp-settings";

export const runtime = "nodejs";

export async function POST() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const settings = await getSmtpSettings();
    if (!settings) return NextResponse.json({ error: "Save complete SMTP settings before sending a test." }, { status: 400 });

    await sendSmtpMail(settings, {
      to: settings.username,
      subject: "CoDesign Forge SMTP test",
      text: "SMTP delivery is configured for the CoDesign Forge website contact form.",
    });
    return NextResponse.json({ ok: true, message: `Test email accepted by SMTP for ${settings.username}.` }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("SMTP test delivery failed.", error instanceof Error ? error.message : "Unknown SMTP error");
    return NextResponse.json({ error: "SMTP test failed. Check the settings and server logs." }, { status: 502 });
  }
}
