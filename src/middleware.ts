import { NextResponse, type NextRequest } from "next/server";
import brandSvgPaths from "@/lib/brand-svg-paths.json";

const brandSvgs = new Set(brandSvgPaths);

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
  // React uses eval() in development for callstack reconstruction (and
  // Turbopack HMR needs it too), so only allow it outside production.
  const devEval = process.env.NODE_ENV !== "production" ? " 'unsafe-eval'" : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'${devEval} https://challenges.cloudflare.com`,
    // 'unsafe-inline' stays for styles: the app renders ~2k inline style
    // attributes (React/motion) and MagicUI <style> elements; removing it
    // would break visuals. Images/media are self-hosted (verified across
    // pages), so no bare https: allowance — the admin media library serves
    // uploads from this origin, and external image URLs will be blocked.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "media-src 'self' data: blob:",
    "manifest-src 'self'",
    "font-src 'self' data:",
    "connect-src 'self' https://challenges.cloudflare.com",
    "frame-src https://challenges.cloudflare.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/admin")) {
    const blocked = csrf(request);
    if (blocked.status === 403) return blocked;
  }

  // Fresh nonce per request, forwarded to the app via headers so Next.js
  // stamps it onto its inline scripts (in layout via headers()).
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = buildCsp(nonce);
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const response = brandSvgs.has(request.nextUrl.pathname)
    ? NextResponse.rewrite(new URL(`/api/brand-svg${request.nextUrl.pathname}`, request.url), { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and Next metadata files (images keep their own caching).
    "/((?!_next/static|_next/image|favicon.ico|favicon-48.png|favicon-192.png|favicon.svg|apple-touch-icon.png|opengraph-image|robots.txt|sitemap.xml|llms.txt).*)",
  ],
};
