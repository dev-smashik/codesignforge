import type { Metadata } from "next";
import Link from "next/link";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { BlogCard } from "@/components/blog/blog-card";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPosts } from "@/lib/blog";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { normalizeTagList } from "@/lib/site-content";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Blog | Codesign Forge",
    description: "Practical guides on UI/UX design pricing, SaaS product timelines, Webflow vs custom development, and building digital products that grow.",
    path: "/blog",
  });
}

type PageProps = { searchParams: Promise<{ tag?: string }> };

export default async function BlogPage({ searchParams }: PageProps) {
  const { tag } = await searchParams;
  const selectedTag = tag ?? "All";
  const [content, posts] = await Promise.all([getWebsiteContent(), getBlogPosts()]);
  const blogCopy = content.blogPage;

  // Tags managed on the Blog page come first; keep any post-only tags so old
  // articles never lose their filter entry.
  const tags = ["All", ...Array.from(new Set([...normalizeTagList(blogCopy.tags), ...posts.flatMap((p) => p.tags)])).sort()];
  const countFor = (t: string) => (t === "All" ? posts.length : posts.filter((p) => p.tags.includes(t)).length);
  const filtered = selectedTag === "All" ? posts : posts.filter((p) => p.tags.includes(selectedTag));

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
      <HomeNavbar page="blog" />
      <main className="blog-page">
        <section className="blog-hero">
          <p className="blog-eyebrow">{blogCopy.eyebrow}</p>
          <h1>{blogCopy.heading}</h1>
          <p className="blog-hero-lede">{blogCopy.lede}</p>
          {tags.length > 1 && (
            <nav className="blog-tag-filter" aria-label="Filter articles by tag">
              {tags.map((t) => (
                <Link
                  key={t}
                  href={t === "All" ? "/blog" : `/blog?tag=${encodeURIComponent(t)}`}
                  className={`blog-filter-chip${t === selectedTag ? " is-active" : ""}`}
                  aria-current={t === selectedTag ? "true" : undefined}
                >
                  {t} <span className="blog-filter-count">{countFor(t)}</span>
                </Link>
              ))}
            </nav>
          )}
        </section>

        <section className="blog-grid" aria-label="Blog articles">
          {filtered.map((post) => (
            <BlogCard key={post.slug} post={post} />
          ))}
          {filtered.length === 0 && <p className="blog-empty">No articles under this tag yet. Check back soon.</p>}
          {selectedTag === "All" && posts.length === 0 && (
            <p className="blog-empty">New articles are on the way. Check back soon.</p>
          )}
        </section>
      </main>
      <ServiceFooter />
    </SiteContentProvider>
  );
}
