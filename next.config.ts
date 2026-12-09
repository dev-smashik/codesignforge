import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a compact Node.js server bundle suitable for cPanel's
  // Application Manager. Runtime routes (including the subscription API)
  // remain enabled; this is not a static export.
  output: "standalone",
  poweredByHeader: false,
  // The homepage lives at the root; /home is only a legacy alias.
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: true }];
  },
};

export default nextConfig;
