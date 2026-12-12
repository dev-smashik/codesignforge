import "server-only";

// Central audit logging for security-relevant events. Lines land in the
// Passenger stderr log (app root stderr.log) and are searchable by the
// [audit] / [admin] prefixes. Values are control-char stripped so
// attacker-controlled input cannot forge extra log lines.

export function clientIp(request: Request): string {
  const raw =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "";
  return /^[0-9a-fA-F:.]{1,45}$/.test(raw) ? raw : "unknown";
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
