import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { auditWarn } from "@/lib/audit-log";
import { getSmtpSettingsForDelivery, sendSmtpMail } from "@/lib/smtp-settings";
import { SITE_URL } from "@/lib/seo";

/** Double opt-in tokens live for 48 hours. */
export const TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

export function hashSubscribeToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createSubscribeToken(): { token: string; tokenHash: string; expiresAt: Date } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashSubscribeToken(token),
    expiresAt: new Date(Date.now() + TOKEN_TTL_MS),
  };
}

/**
 * Emails the confirmation link for a pending subscription. Only the token
 * hash is stored server-side; the plaintext exists solely in this email.
 * Failures are logged as warnings and never surfaced to the subscribing
 * visitor (the API always answers generically).
 */
export async function sendConfirmationEmail(email: string, token: string): Promise<boolean> {
  try {
    const smtp = await getSmtpSettingsForDelivery();
    if (!smtp) {
      auditWarn("subscribe.confirmation-unavailable", { domain: email.split("@")[1] || "" });
      return false;
    }
    const link = `${SITE_URL}/api/notifications/confirm?token=${encodeURIComponent(token)}`;
    await sendSmtpMail(smtp, {
      to: email,
      subject: "Confirm your Codesign Forge subscription",
      text: [
        "Thanks for subscribing to Codesign Forge updates.",
        "",
        "Please confirm your subscription by opening this link (valid for 48 hours):",
        link,
        "",
        "If you didn't request this, you can ignore this email — you won't be subscribed.",
        "",
        "— Codesign Forge",
        "hello@codesignforge.com",
      ].join("\n"),
    });
    return true;
  } catch (error) {
    auditWarn("subscribe.confirmation-failed", {
      domain: email.split("@")[1] || "",
      error: error instanceof Error ? error.message : "unknown",
    });
    return false;
  }
}
