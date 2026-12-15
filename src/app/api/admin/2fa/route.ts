import { NextResponse } from "next/server";
import { z } from "zod";
import QRCode from "qrcode";
import { isAdminSessionValid } from "@/lib/admin-auth";
import {
  confirmTotpSetup,
  countUnusedRecoveryCodes,
  disableTotp,
  generateRecoveryCodes,
  getTotpSetting,
  startTotpSetup,
  verifySecondFactor,
} from "@/lib/admin-2fa";
import { otpauthUrl } from "@/lib/totp";
import { auditLog } from "@/lib/audit-log";

export const dynamic = "force-dynamic";

const ACCOUNT = "hello@codesignforge.com";

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const row = await getTotpSetting();
  return NextResponse.json({
    enabled: Boolean(row?.enabled),
    setupPending: Boolean(row && !row.enabled),
    recoveryCodesRemaining: row?.enabled ? await countUnusedRecoveryCodes() : 0,
  });
}

const actionSchema = z.object({
  action: z.enum(["setup", "confirm", "disable", "regen-recovery"]),
  code: z.string().trim().max(64).optional(),
});

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  let json: unknown;
  try { json = await request.json(); } catch { json = null; }
  const parsed = actionSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { action, code } = parsed.data;

  try {
    if (action === "setup") {
      const secret = await startTotpSetup();
      const url = otpauthUrl(secret, ACCOUNT);
      const qrCodeDataUrl = await QRCode.toDataURL(url, { width: 260, margin: 2 });
      auditLog("admin.2fa.setup-started");
      return NextResponse.json({ secret, otpauthUrl: url, qrCodeDataUrl });
    }
    if (action === "confirm") {
      if (!code || !(await confirmTotpSetup(code))) {
        return NextResponse.json({ error: "That code is not correct. Scan the QR code again and try the current code." }, { status: 400 });
      }
      const recoveryCodes = await generateRecoveryCodes();
      auditLog("admin.2fa.enabled");
      return NextResponse.json({ enabled: true, recoveryCodes });
    }
    if (action === "disable") {
      if (!code || !(await verifySecondFactor(code))) {
        return NextResponse.json({ error: "Enter a current authenticator or recovery code to disable 2FA." }, { status: 400 });
      }
      await disableTotp();
      auditLog("admin.2fa.disabled");
      return NextResponse.json({ enabled: false });
    }
    // regen-recovery (requires an existing full session, checked above)
    const row = await getTotpSetting();
    if (!row?.enabled) return NextResponse.json({ error: "Two-factor authentication is not enabled." }, { status: 400 });
    const recoveryCodes = await generateRecoveryCodes();
    auditLog("admin.2fa.recovery-regenerated");
    return NextResponse.json({ recoveryCodes });
  } catch {
    return NextResponse.json({ error: "Two-factor settings are temporarily unavailable." }, { status: 503 });
  }
}
