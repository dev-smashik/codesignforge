import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPost, getBlogPosts, getReadMinutes } from "@/lib/blog";
import { BlogCard, formatBlogDate } from "@/components/blog/blog-card";
import { BlogToc } from "@/components/blog/blog-toc";
import { CopyCodeBlocks } from "@/components/blog/copy-code-blocks";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { pageMetadata, SITE_URL } from "@/lib/seo";

type TocItem = { id: string; text: string; level: number };

function slugify(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
}

/** Add ids to h2/h3 headings so the sidebar TOC can anchor to them. */
function withHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const seen = new Map<string, number>();
  const toc: TocItem[] = [];
  const out = html.replace(/<(h2|h3)>([\s\S]*?)<\/\1>/gi, (_m, tag: string, inner: string) => {
    const text = inner.replace(/<[^>]*>/g, "").trim();
    const base = slugify(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const id = n === 0 ? base : `${base}-${n}`;
    toc.push({ id, text, level: tag === "h3" ? 3 : 2 });
    return `<${tag} id="${id}">${inner}</${tag}>`;
  });
  return { html: out, toc };
}

export const revalidate = 60;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Article Not Found | Codesign Forge" };
  return pageMetadata({
    title: `${post.title} | Codesign Forge`,
    description: post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    // Always serve a JPEG preview: covers can be WebP, which some apps refuse.
    image: post.cover ? `/api/og/blog/${post.slug}` : undefined,
  });
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const [content, post, allPosts] = await Promise.all([getWebsiteContent(), getBlogPost(slug), getBlogPosts()]);
  if (!post) notFound();
  const { html: bodyHtml, toc } = withHeadingIds(sanitizeRichTextHtml(post.bodyHtml));
  const related = allPosts
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => {
      const score = (p: typeof a) => p.tags.filter((t) => post.tags.includes(t)).length;
      return score(b) - score(a);
    })
    .slice(0, 3);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.date,
        author: post.author
          ? { "@type": "Person", name: post.author, ...(post.authorImage ? { image: post.authorImage } : {}) }
          : { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
        keywords: post.tags.join(", "),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: `${SITE_URL}/blog/${post.slug}` },
        ],
      },
    ],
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
        <div className="blog-article-layout">
          <article className="blog-article">
            <header className="blog-article-header">
              <p className="blog-article-nav">
                <Link href="/blog" className="blog-back">← All articles</Link>
                {post.tags.length > 0 && (
                  <span className="blog-tag-row">
                    {post.tags.map((t) => (
                      <Link key={t} href={`/blog?tag=${encodeURIComponent(t)}`} className="blog-tag">{t}</Link>
                    ))}
                  </span>
                )}
              </p>
              <h1>{post.title}</h1>
              {post.description && <p className="blog-article-lede">{post.description}</p>}
              <p className="blog-article-meta">
                <span className="blog-author-byline">
                {post.authorImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.authorImage} alt="" className="blog-author-avatar" />
                ) : post.author ? (
                  <span className="blog-author-avatar blog-author-initials" aria-hidden="true">{post.author.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}</span>
                ) : null}
                <span>By {post.author || "Codesign Forge Team"}</span>
              </span>
                <span> · </span>
                <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
                <span> · {getReadMinutes(post)} min read</span>
              </p>
            </header>
            {post.cover && (
              <p className="blog-article-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={post.cover} alt={post.title} />
              </p>
            )}
            <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
            <CopyCodeBlocks />
            <footer className="blog-article-footer">
              <h2>Have a project in mind?</h2>
              <p>Subscriptions start at $2,900/month, fixed projects from $15k, and smaller tasks from $2K. Tell us what you are building.</p>
              <Link className="blog-cta" href="/contact">Start a project →</Link>
            </footer>
          </article>

          <aside className="blog-aside">
            <div className="blog-aside-sticky">
              {toc.length > 1 && <BlogToc items={toc} />}
              <div className="blog-aside-cta">
                <h2>Have a project in mind?</h2>
                <p>Tell us what you are building — we reply within one business day.</p>
                <Link className="blog-cta" href="/contact">Start a project →</Link>
              </div>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="blog-readmore" aria-label="Related articles">
            <h2>Read more</h2>
            <div className="blog-grid">
              {related.map((p) => (
                <BlogCard key={p.slug} post={p} />
              ))}
            </div>
          </section>
        )}
      </main>
      <ServiceFooter />
    </SiteContentProvider>
  );
}
