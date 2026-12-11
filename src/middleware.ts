import { NextResponse, type NextRequest } from "next/server";

// CSRF defense-in-depth for admin API mutations: browsers always send an
// Origin header on POST/PUT/DELETE fetches, so reject cross-origin calls.
// Non-browser clients (no Origin) are unaffected; the signed session
// cookie (SameSite=strict) remains the primary control.
export function middleware(request: NextRequest) {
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

export const config = {
  matcher: ["/api/admin/:path*"],
};
