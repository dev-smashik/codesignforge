import { NextResponse, type NextRequest } from "next/server";

// CSRF defense-in-depth for admin API mutations: browsers always send an
// Origin header on POST/PUT/DELETE fetches, so reject cross-origin calls.
// Non-browser clients (no Origin) are unaffected; the signed session
// cookie (SameSite=strict) remains the primary control.
function csrf(request: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return NextResponse.next();
  const origin = request.headers.get("origin");
  if (!origin) return NextResponse.next();
  try {
    if (new URL(origin).host === request.headers.get("host")) return NextResponse.next();
  } catch {
    // Malformed Origin header: fall through to rejection.
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

function buildCsp(nonce: string) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

function withSecurityHeaders(request: NextRequest, response: NextResponse) {
  // Per-request nonce: Next.js applies it to its inline scripts automatically
  // when the CSP header carries a nonce, so no 'unsafe-inline'/'unsafe-eval' needed.
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const proxied = NextResponse.next({ request: { headers: requestHeaders } });
  proxied.headers.set("Content-Security-Policy", csp);
  proxied.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  proxied.headers.set("X-Content-Type-Options", "nosniff");
  proxied.headers.set("X-Frame-Options", "SAMEORIGIN");
  proxied.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  proxied.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return proxied;
}

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/admin")) {
    const blocked = csrf(request);
    if (blocked.status === 403) return blocked;
  }
  return withSecurityHeaders(request, NextResponse.next());
}

export const config = {
  matcher: [
    // Everything except static assets and Next metadata files (images keep their own caching).
    "/((?!_next/static|_next/image|favicon.ico|favicon-48.png|favicon-192.png|favicon.svg|apple-touch-icon.png|opengraph-image|robots.txt|sitemap.xml|llms.txt).*)",
  ],
};
