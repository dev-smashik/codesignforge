import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { clientIp } from "@/lib/audit-log";
import { getSmtpSettingsForDelivery, sendSmtpMail } from "@/lib/smtp-settings";

export const adminTokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export function requestDevice(request: Request) {
  const userAgent = (request.headers.get("user-agent") || "Unknown browser").slice(0, 512);
  const browser = /Edg\//.test(userAgent) ? "Edge" : /Firefox\//.test(userAgent) ? "Firefox" : /Chrome\//.test(userAgent) ? "Chrome" : /Safari\//.test(userAgent) ? "Safari" : "Unknown browser";
  const os = /Windows/.test(userAgent) ? "Windows" : /Android/.test(userAgent) ? "Android" : /iPhone|iPad|iOS/.test(userAgent) ? "iOS" : /Mac OS/.test(userAgent) ? "macOS" : /Linux/.test(userAgent) ? "Linux" : "Unknown OS";
  const country = request.headers.get("cf-ipcountry") || request.headers.get("x-vercel-ip-country") || "";
  const city = request.headers.get("cf-ipcity") || request.headers.get("x-vercel-ip-city") || "";
  const location = [city, country].filter(Boolean).join(", ").slice(0, 160);
  return { userAgent, device: `${browser} · ${os}`, location };
}

export async function isAdminIpBlocked(ipAddress: string) {
  if (ipAddress === "unknown") return false;
  return Boolean(await prisma.adminBlockedIp.findUnique({ where: { ipAddress }, select: { ipAddress: true } }));
}

export async function registerAdminLogin(request: Request, token: string) {
  const ipAddress = clientIp(request);
  const { userAgent, device, location } = requestDevice(request);
  const now = new Date();
  const payload = token.slice(0, token.lastIndexOf("."));
  const expiresAt = new Date(Number(payload.split(":")[2]) * 1000);
  const event = await prisma.adminLoginEvent.create({ data: { tokenHash: adminTokenHash(token), ipAddress, userAgent, device, location, status: "active", lastSeenAt: now, expiresAt } });
  const settings = await prisma.adminSecuritySetting.findUnique({ where: { id: "primary" } });
  if (settings?.notifyOnLogin) {
    try {
      const smtp = await getSmtpSettingsForDelivery();
      if (!smtp) throw new Error("SMTP is not configured.");
      await sendSmtpMail(smtp, { to: settings.notificationEmail, subject: "Admin sign-in · Codesign Forge", text: `A successful admin sign-in was detected.\n\nTime: ${now.toISOString()}\nIP: ${ipAddress}\nLocation: ${location || "Not provided by the hosting network"}\nDevice: ${device}\n\nIf this wasn't you, open Admin → Security and revoke the session or block the IP.` });
    } catch (error) { console.error("Admin login notification failed.", error instanceof Error ? error.message : "Unknown email error"); }
  }
  return event;
}

export async function recordAdminLoginAttempt(request: Request, status: "failed" | "blocked") {
  const ipAddress = clientIp(request);
  const { userAgent, device, location } = requestDevice(request);
  await prisma.adminLoginEvent.create({ data: { ipAddress, userAgent, device, location, status } });
}
