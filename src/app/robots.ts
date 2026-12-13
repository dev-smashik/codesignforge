import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/", "/home"],
      },
      // AI search / generative engines: explicitly welcome
      {
        userAgent: ["GPTBot", "ChatGPT-User", "OAI-SearchBot", "ClaudeBot", "Claude-User", "PerplexityBot", "Perplexity-User", "Google-Extended", "CCBot", "Applebot-Extended", "Amazonbot", "cohere-ai"],
        allow: "/",
        disallow: ["/admin", "/admin/", "/api/", "/home"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: "codesignforge.com",
  };
}
