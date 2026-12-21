import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // Public media and OG images live under /api; allow exactly those
        // read-only endpoints while the rest of the API stays private.
        allow: ["/", "/api/media/", "/api/og/"],
        disallow: ["/admin", "/admin/", "/api/", "/home"],
      },
      // AI search / generative engines: explicitly welcome
      {
        userAgent: ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "CCBot", "Applebot-Extended", "Amazonbot", "cohere-ai"],
        allow: ["/", "/api/media/", "/api/og/"],
        disallow: ["/admin", "/admin/", "/api/", "/home"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: "codesignforge.com",
  };
}
