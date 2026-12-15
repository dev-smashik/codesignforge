import "server-only";

// Central audit logging for security-relevant events. Lines land in the
// Passenger stderr log (app root stderr.log) and are searchable by the
// [audit] / [admin] prefixes. Values are control-char stripped so
// attacker-controlled input cannot forge extra log lines.

const IP_PATTERN = /^[0-9a-fA-F:.]{1,45}$/;

export function clientIp(request: Request): string {
  // Prefer X-Real-IP (set by the front proxy to the real client). Otherwise
  // take the LAST entry of X-Forwarded-For: proxies append the address they
  // received the connection from, while everything a client sends itself
  // sits at the front of the chain — trusting the first entry would let
  // anyone spoof their IP and bypass per-IP rate limits/audit attribution.
  const realIp = request.headers.get("x-real-ip")?.trim() || "";
  if (IP_PATTERN.test(realIp)) return realIp;
  const forwarded = (request.headers.get("x-forwarded-for") || "")
    .split(",")
    .map((part) => part.trim())
    .filter((part) => IP_PATTERN.test(part));
  return forwarded[forwarded.length - 1] || "unknown";
}

function clean(value: unknown): string {
  return String(value).replace(/[\r\n\t]/g, " ").slice(0, 160);
}

function format(event: string, details?: Record<string, unknown>): string {
  if (!details) return `[audit] ${event}`;
  const suffix = Object.entries(details)
    .map(([key, value]) => `${key}=${clean(value)}`)
    .join(" ");
  return `[audit] ${event} ${suffix}`;
}

export function auditLog(event: string, details?: Record<string, unknown>) {
  console.info(format(event, details));
}

export function auditWarn(event: string, details?: Record<string, unknown>) {
  console.warn(format(event, details));
}
