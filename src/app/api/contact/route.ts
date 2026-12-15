import { z } from "zod";
import { auditLog, auditWarn, clientIp } from "@/lib/audit-log";
import { hasExcessiveLinks, isDisposableOrPlaceholderEmail } from "@/lib/contact-validation";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";
import { getSmtpSettingsForDelivery, sendSmtpMail } from "@/lib/smtp-settings";

export const runtime = "nodejs";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  source: z.string().trim().max(120).optional().default("Not specified"),
  subject: z.string().trim().min(3).max(180),
  project: z.string().trim().min(20).max(5000),
  budget: z.string().trim().max(80).optional().default("Not specified"),
  companySiteCheck: z.string().max(200).optional().default(""),
  captchaToken: z.string().max(4000).optional().default(""),
});

// Cloudflare Turnstile verification. Fail-closed in production: if the
// secret key is missing there, reject rather than silently skip the captcha
// (the secret is configured in the cPanel app environment). In development
// the check is skipped so local forms work without a widget key.
async function verifyTurnstile(token: string, ipAddress: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("[contact] TURNSTILE_SECRET_KEY is not configured in production; rejecting submission.");
      return false;
    }
    return true;
  }
  if (!token) return false;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ipAddress }),
    });
    const data = await response.json() as { success?: boolean; hostname?: string };
    if (!data.success) return false;
    return !data.hostname || data.hostname.endsWith("codesignforge.com");
  } catch {
    return false;
  }
}

function response(success: boolean, message: string, status: number) {
  return Response.json(
    { success, message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length") ?? 0) > 16_000) {
    return response(false, "Your message is too large. Please shorten it and try again.", 413);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return response(false, "Please check the form and try again.", 400);
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return response(false, "Please check your name, email, and project description.", 400);
  }

  // Never tell the sender a message was delivered when the spam trap was filled.
  if (parsed.data.companySiteCheck) {
    auditWarn("contact.rejected", { reason: "honeypot", ip: clientIp(request) });
    return response(false, "We couldn't send your message. Please try again or email us directly.", 400);
  }

  if (isDisposableOrPlaceholderEmail(parsed.data.email)) {
    auditWarn("contact.rejected", { reason: "disposable-email", ip: clientIp(request), domain: parsed.data.email.split("@")[1] || "" });
    return response(false, "Please use a real work email so we can reply to you.", 400);
  }

  if (hasExcessiveLinks(parsed.data.subject, parsed.data.project)) {
    auditWarn("contact.rejected", { reason: "too-many-links", ip: clientIp(request) });
    return response(false, "Your message contains too many links. Please remove some and try again.", 400);
  }

  try {
    const ipAddress = clientIp(request);
    const withinLimit = await checkNotificationRateLimit(ipAddress, 5);
    // Global cap as backstop if per-IP attribution is ever spoofed.
    const withinGlobalLimit = withinLimit
      ? await checkNotificationRateLimit("global", 100, "contact-global")
      : false;
    if (!withinLimit || !withinGlobalLimit) {
      auditWarn("contact.rejected", { reason: "rate-limited", ip: ipAddress });
      return response(false, "Too many attempts. Please wait a little and try again.", 429);
    }

    if (!(await verifyTurnstile(parsed.data.captchaToken, ipAddress))) {
      auditWarn("contact.rejected", { reason: "captcha-failed", ip: ipAddress });
      return response(false, "Captcha verification failed. Please complete the check and try again.", 400);
    }

    const smtp = await getSmtpSettingsForDelivery();
    if (!smtp) {
      return response(false, "Email sending is not configured yet. Please email hello@codesignforge.com directly.", 503);
    }

    const { name, email, source, subject, project, budget } = parsed.data;
    await sendSmtpMail(smtp, {
      to: "hello@codesignforge.com",
      replyTo: email,
      subject: `Website contact: ${subject}`,
      text: [
        "A visitor sent a message through the contact form.",
        "",
        `Name: ${name}`,
        `Email: ${email}`,
        `Subject: ${subject}`,
        `Where they found us: ${source}`,
        `Budget: ${budget}`,
        "",
        "Project description:",
        project,
      ].join("\n"),
    });

    auditLog("contact.accepted", { ip: ipAddress, domain: email.split("@")[1] || "" });
    return response(true, "Thanks, your message has been sent to our team.", 200);
  } catch (error) {
    console.error("Contact form SMTP delivery failed.", error instanceof Error ? error.message : "Unknown SMTP error");
    return response(false, "We couldn't send your message. Please try again or email us directly.", 500);
  }
}
