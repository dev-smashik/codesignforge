import { SITE_URL } from "@/lib/seo";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPosts } from "@/lib/blog";
import { serviceSlug } from "@/lib/service-detail-content";

export const revalidate = 60;

export async function GET() {
  const [content, posts] = await Promise.all([getWebsiteContent(), getBlogPosts()]);
  const services = [...(content.servicePage?.services?.items ?? []), ...(content.services?.items ?? [])];
  const seen = new Set<string>();
  const serviceLines = services
    .filter((s) => {
      if (!s?.title) return false;
      const slug = serviceSlug(s.title);
      if (seen.has(slug)) return false;
      seen.add(slug);
      return true;
    })
    .map((s) => `- [${s.title}](${SITE_URL}/services/${serviceSlug(s.title)}): ${(s as { description?: string }).description ?? ""}`.trim());

  const lines = [
    "# Codesign Forge",
    "",
    "> Codesign Forge is a digital product design and engineering agency based in Dhaka, Bangladesh, working with clients worldwide. It combines UI/UX product design, branding and identity, web and software development (including Webflow and Framer), and AI-powered solutions under one team — from idea to launch and beyond.",
    "",
    "## Key facts",
    "",
    "- **Name:** Codesign Forge (also styled CoDesign Forge)",
    "- **Location:** Dhaka, Bangladesh — serves clients worldwide",
    "- **Contact email:** hello@codesignforge.com",
    "- **Phone:** +880 1621 942031",
    "- **Subscription pricing:** starts at $2,900/month (Starter), $5,900/month (Professional), $9,900/month (Business), cancel anytime",
    "- **Fixed-scope projects:** typically $15k–$40k, with a fixed quote after a two-week discovery phase",
    "- **Smaller tasks:** start from $2K",
    "- **Typical engagement length:** around twelve weeks from kickoff to launch",
    "- **Client rating shown on site:** 4.8/5 from 10+ client reviews",
    "",
    "## Services",
    "",
    ...serviceLines,
    "",
    "## Pricing",
    "",
    `- [Pricing plans](${SITE_URL}/pricing): Subscription plans from $2,900/month; fixed projects $15k–$40k; smaller tasks from $2K.`,
    "",
    "## Case studies",
    "",
    ...((content.projectsPage?.items ?? []).map(
      (p) => `- [${p.title}](${SITE_URL}/projects/${encodeURIComponent(((p as { slug?: string }).slug?.trim() || p.id) as string)}): ${p.description.replace(/<[^>]*>/g, " ").trim().slice(0, 200)}`,
    )),
    "",
    "## Blog",
    "",
    ...posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${p.description}`),
    "",
    "## Company pages",
    "",
    `- [Home](${SITE_URL}/): Overview of services, process, and testimonials`,
    `- [About](${SITE_URL}/about): Team and how Codesign Forge works`,
    `- [Projects](${SITE_URL}/projects): Selected client work and case studies`,
    `- [Contact](${SITE_URL}/contact): Start a project — replies within one working day`,
    `- [Booking](${SITE_URL}/booking): Book a free 30-minute discovery call`,
    "",
    "## Common questions",
    "",
    ...((content.faq?.items ?? []).map((item) => `- Q: ${item.question} A: ${(item.answer ?? []).join(" ")}`)),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, s-maxage=60, stale-while-revalidate" },
  });
}
