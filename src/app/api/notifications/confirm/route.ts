import { auditLog } from "@/lib/audit-log";
import { hashSubscribeToken } from "@/lib/notification-subscribe";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function textResponse(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/**
 * Double opt-in redemption. The plaintext token only ever existed in the
 * confirmation email; it is looked up by its SHA-256 hash and consumed
 * (single use) on success. A future newsletter UI can link here or proxy
 * this endpoint.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  if (!token || token.length > 200) {
    return textResponse("This confirmation link is invalid. Please subscribe again on codesignforge.com.", 400);
  }

  const subscriber = await prisma.notificationSubscriber.findUnique({
    where: { tokenHash: hashSubscribeToken(token) },
  });
  if (!subscriber) {
    return textResponse("This confirmation link is invalid or has already been used. Please subscribe again on codesignforge.com.", 400);
  }
  if (!subscriber.tokenExpiresAt || subscriber.tokenExpiresAt.getTime() < Date.now()) {
    return textResponse("This confirmation link has expired. Please subscribe again on codesignforge.com to get a new one.", 410);
  }

  await prisma.notificationSubscriber.update({
    where: { id: subscriber.id },
    data: { status: "confirmed", confirmedAt: new Date(), tokenHash: null, tokenExpiresAt: null },
  });
  auditLog("subscribe.confirmed", { domain: subscriber.email.split("@")[1] || "" });
  return textResponse("Subscription confirmed. Welcome aboard — you'll receive Codesign Forge updates at this address.", 200);
}
