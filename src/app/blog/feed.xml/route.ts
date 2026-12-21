import { getBlogPosts } from "@/lib/blog";
import { getWebsiteContent } from "@/lib/website-content";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const revalidate = 60;

function escapeXml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Accepts both date-only ("2026-12-19") and full ISO timestamps. */
function toRfc822(value?: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value.includes("T") ? value : `${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? undefined : date.toUTCString();
}

export async function GET() {
  const [posts, content] = await Promise.all([getBlogPosts(), getWebsiteContent()]);
  const description = content.blogPage.lede || "Articles from Codesign Forge on product design, engineering and growth.";

  const items = posts.map((post) => {
    const url = `${SITE_URL}/blog/${post.slug}`;
    const published = toRfc822(post.date);
    const updated = toRfc822(post.updatedAt) ?? published;
    return [
      "<item>",
      `<title>${escapeXml(post.title)}</title>`,
      `<link>${escapeXml(url)}</link>`,
      `<guid isPermaLink="true">${escapeXml(url)}</guid>`,
      post.description ? `<description>${escapeXml(post.description)}</description>` : "",
      published ? `<pubDate>${published}</pubDate>` : "",
      updated ? `<atom:updated>${updated}</atom:updated>` : "",
      post.author ? `<dc:creator>${escapeXml(post.author)}</dc:creator>` : "",
      "</item>",
    ].filter(Boolean).join("");
  });

  const lastBuild = posts
    .map((post) => post.updatedAt ?? post.date)
    .filter(Boolean)
    .sort()
    .at(-1);

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${escapeXml(`${SITE_NAME} Blog`)}</title>
<link>${SITE_URL}/blog</link>
<description>${escapeXml(description)}</description>
<language>en</language>
<atom:link href="${SITE_URL}/blog/feed.xml" rel="self" type="application/rss+xml" />
${lastBuild ? `<lastBuildDate>${toRfc822(lastBuild)}</lastBuildDate>` : ""}
${items.join("\n")}
</channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    },
  });
}
