import type { Metadata } from "next";
import Link from "next/link";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPosts } from "@/lib/blog";
import { pageMetadata, SITE_URL } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Blog | Codesign Forge",
    description: "Practical guides on UI/UX design pricing, SaaS product timelines, Webflow vs custom development, and building digital products that grow.",
    path: "/blog",
  });
}

export default async function BlogPage() {
  const [content, posts] = await Promise.all([getWebsiteContent(), getBlogPosts()]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: posts.map((post, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${SITE_URL}/blog/${post.slug}`,
      name: post.title,
    })),
  };
  return (
    <SiteContentProvider content={content}>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeNavbar page="about" />
      <main className="blog-page">
        <section className="blog-hero">
          <p className="blog-eyebrow">Codesign Forge Blog</p>
          <h1>Insights on design, product &amp; growth</h1>
          <p className="blog-hero-lede">Practical guides on pricing, timelines, and building digital products — no fluff, just what actually works.</p>
        </section>
        <section className="blog-grid" aria-label="Blog articles">
          {posts.map((post) => (
            <article className="blog-card" key={post.slug}>
              <p className="blog-card-meta">
                <time dateTime={post.date}>{new Date(`${post.date}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</time>
                {post.tags.length > 0 && <span> · {post.tags.join(", ")}</span>}
              </p>
              <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
              <p>{post.description}</p>
              <Link className="blog-card-link" href={`/blog/${post.slug}`}>Read article →</Link>
            </article>
          ))}
          {posts.length === 0 && <p className="blog-empty">New articles are on the way. Check back soon.</p>}
        </section>
      </main>
      <ServiceFooter />
    </SiteContentProvider>
  );
}
