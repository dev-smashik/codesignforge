import { Prisma } from "@/generated/prisma/client";
import { auditWarn, clientIp } from "@/lib/audit-log";
import { isDisposableOrPlaceholderEmail } from "@/lib/contact-validation";
import { subscribeEmailSchema } from "@/lib/notification-schema";
import { checkNotificationRateLimit } from "@/lib/notification-rate-limit";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function jsonResponse(
  body: { success: boolean; message: string },
  status: number,
) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return jsonResponse(
      { success: false, message: "Please enter a valid email address." },
      400,
    );
  }

  const parsed = subscribeEmailSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse(
      { success: false, message: "Please enter a valid email address." },
      400,
    );
  }

  if (isDisposableOrPlaceholderEmail(parsed.data.email)) {
    auditWarn("subscribe.rejected", { reason: "disposable-email", ip: clientIp(request), domain: parsed.data.email.split("@")[1] || "" });
    return jsonResponse(
      { success: false, message: "Please enter a valid email address." },
      400,
    );
  }

  try {
    const ipAddress = clientIp(request);
    const withinLimit = await checkNotificationRateLimit(ipAddress, 20, "subscribe");
    // Global cap as backstop if per-IP attribution is ever spoofed.
    const withinGlobalLimit = withinLimit
      ? await checkNotificationRateLimit("global", 200, "subscribe-global")
      : false;

    if (!withinLimit || !withinGlobalLimit) {
      auditWarn("subscribe.rejected", { reason: "rate-limited", ip: ipAddress });
      return jsonResponse(
        { success: false, message: "Too many attempts. Please try again later." },
        429,
      );
    }

    const { email } = parsed.data;
    // Generic response either way: never reveal whether an address is
    // already subscribed (prevents email enumeration). The unique
    // constraint below turns a duplicate into the same generic success.
    const GENERIC = { success: true, message: "Thanks! If this email isn't already registered, we've subscribed it." } as const;

    await prisma.notificationSubscriber.create({ data: { email } });

    return jsonResponse(GENERIC, 201);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return jsonResponse(
        { success: true, message: "Thanks! If this email isn't already registered, we've subscribed it." },
        201,
      );
    }

    console.error("Subscribe failed.", error instanceof Error ? error.message : "Unknown error");
    return jsonResponse(
      { success: false, message: "Something went wrong. Please try again." },
      500,
    );
  }
}
