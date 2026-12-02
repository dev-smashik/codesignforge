import { z } from "zod";
import nodemailer from "nodemailer";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";

export const runtime = "nodejs";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  source: z.string().trim().max(120).optional().default("Not specified"),
  subject: z.string().trim().min(3).max(180),
  project: z.string().trim().min(10).max(5000),
  budget: z.string().trim().max(80).optional().default("Not specified"),
  companySiteCheck: z.string().max(200).optional().default(""),
});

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
    return response(false, "We couldn't send your message. Please try again or email us directly.", 400);
  }

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 465);
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.CONTACT_FROM_EMAIL || user;
  if (!host || !user || !password || !from || !Number.isInteger(port) || port < 1 || port > 65535) {
    console.error("Contact email delivery is missing valid SMTP settings.");
    return response(false, "Email sending is not configured yet. Please email hello@codesignforge.com directly.", 503);
  }

  try {
    const ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const withinLimit = await checkNotificationRateLimit(ipAddress);
    if (!withinLimit) {
      return response(false, "Too many attempts. Please wait a little and try again.", 429);
    }

    const { name, email, source, subject, project, budget } = parsed.data;
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass: password },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
    try {
      await transporter.sendMail({
        from,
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
    } finally {
      transporter.close();
    }

    return response(true, "Thanks, your message has been sent to our team.", 200);
  } catch (error) {
    console.error("Contact form SMTP delivery failed.", error instanceof Error ? error.message : "Unknown SMTP error");
    return response(false, "We couldn't send your message. Please try again or email us directly.", 500);
  }
}
