import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a compact Node.js server bundle suitable for cPanel's
  // Application Manager. Runtime routes (including the subscription API)
  // remain enabled; this is not a static export.
  output: "standalone",
  outputFileTracingIncludes: {
    "/api/brand-svg/*": ["./public/assets/**/*.svg", "./public/blog/covers/*.svg", "./public/bimi/*.svg", "./public/figma/*.svg"],
  },
  poweredByHeader: false,
  // The homepage lives at the root; /home is only a legacy alias.
  async redirects() {
    return [
      { source: "/home", destination: "/", permanent: true },
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.codesignforge.com" }],
        destination: "https://codesignforge.com/:path*",
        permanent: true,
      },
    ];
  },
  // Security headers (incl. nonce-based CSP) are set per-request in
  // src/middleware.ts so every response gets a fresh nonce. Static file
  // paths are excluded there; they rely on these fallback headers.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
