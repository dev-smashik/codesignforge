import { z } from "zod";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";

export const runtime = "nodejs";

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  source: z.string().trim().max(120).optional().default("Not specified"),
  project: z.string().trim().min(10).max(5000),
  budget: z.string().trim().max(80).optional().default("Not specified"),
  website: z.string().max(200).optional().default(""),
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

  // Quietly accept bot submissions without contacting the mail provider.
  if (parsed.data.website) return response(true, "Message received.", 200);

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !from) {
    console.error("Contact email delivery is missing RESEND_API_KEY or CONTACT_FROM_EMAIL.");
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

    const { name, email, source, project, budget } = parsed.data;
    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({
        from,
        to: ["hello@codesignforge.com"],
        reply_to: email,
        subject: "New website contact request",
        text: [
          "A visitor sent a message through the contact form.",
          "",
          `Name: ${name}`,
          `Email: ${email}`,
          `Where they found us: ${source}`,
          `Budget: ${budget}`,
          "",
          "Project description:",
          project,
        ].join("\n"),
      }),
    });

    if (!emailResponse.ok) {
      console.error("Contact email provider rejected a message.", emailResponse.status);
      return response(false, "We couldn't send your message. Please try again or email us directly.", 502);
    }

    return response(true, "Thanks, your message has been sent to our team.", 200);
  } catch (error) {
    console.error("Contact form delivery failed.", error);
    return response(false, "We couldn't send your message. Please try again or email us directly.", 500);
  }
}
