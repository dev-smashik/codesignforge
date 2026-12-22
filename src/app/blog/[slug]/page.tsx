import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPost, getBlogPosts, getReadMinutes, recordBlogView } from "@/lib/blog";
import { BlogCard, formatBlogDate } from "@/components/blog/blog-card";
import { BlogToc } from "@/components/blog/blog-toc";
import { CopyCodeBlocks } from "@/components/blog/copy-code-blocks";
import { RelatedServices } from "@/components/blog/related-services";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { pageMetadata, SITE_URL } from "@/lib/seo";
import { mediaImageAtWidth, responsiveImageSrcSet } from "@/lib/responsive-image";

type TocItem = { id: string; text: string; level: number };

function absoluteUrl(value: string) {
  return value.startsWith("http") ? value : `${SITE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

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

// The CSP nonce in the root layout makes every request dynamic, so an ISR
// cache can never be reused. Declaring it explicitly also prevents Next from
// attempting on-demand static generation, which crashed on headers() with
// DYNAMIC_SERVER_USAGE when the build had no prerendered params.
export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post) return { title: "Article Not Found | Codesign Forge" };
  const keywords = [post.primaryKeyword, ...(post.secondaryKeywords ?? "").split(",")]
    .map((keyword) => keyword?.trim())
    .filter((keyword): keyword is string => Boolean(keyword));
  return pageMetadata({
    title: post.seoTitle || `${post.title} | Codesign Forge`,
    description: post.metaDescription || post.description,
    path: `/blog/${post.slug}`,
    type: "article",
    // Always serve a JPEG preview: covers can be WebP, which some apps refuse.
    image: post.cover ? `/api/og/blog/${post.slug}` : undefined,
    imageAlt: post.title,
    keywords,
  });
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const [content, post, allPosts] = await Promise.all([getWebsiteContent(), getBlogPost(slug), getBlogPosts()]);
  if (!post) notFound();
  // Count real readers only: crawlers, link-preview fetchers and AI bots would
  // otherwise inflate the number. No IP or visitor data is stored.
  const userAgent = (await headers()).get("user-agent") ?? "";
  const isBot = /bot|crawl|spider|slurp|chatgpt|perplexity|claude|google-inspectiontool|facebookexternalhit|whatsapp|telegram|slack|discord|bingpreview|applebot|linkedin/i.test(userAgent);
  const views = isBot ? post.views : await recordBlogView(post.slug);
  const { html: bodyHtml, toc } = withHeadingIds(sanitizeRichTextHtml(post.bodyHtml));
  const related = allPosts
    .filter((p) => p.slug !== post.slug)
    .sort((a, b) => {
      const score = (p: typeof a) => p.tags.filter((t) => post.tags.includes(t)).length;
      return score(b) - score(a);
    })
    .slice(0, 3);
  const postUrl = `${SITE_URL}/blog/${post.slug}`;
  // Use only values that actually exist: the cover falls back to the site card,
  // and the author image is omitted rather than invented.
  const coverImage = post.cover ? absoluteUrl(post.cover) : `${SITE_URL}/opengraph-image`;
  const authorImage = post.authorImage ? absoluteUrl(post.authorImage) : undefined;
  const authorUrl = post.authorSlug ? `${SITE_URL}/authors/${post.authorSlug}` : undefined;
  const keywords = [post.primaryKeyword, ...(post.secondaryKeywords ?? "").split(",")].map((k) => k?.trim()).filter(Boolean);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${postUrl}#article`,
        headline: post.title,
        description: post.metaDescription || post.description,
        image: { "@type": "ImageObject", "@id": `${postUrl}#primaryimage`, url: coverImage, contentUrl: coverImage },
        datePublished: post.date || undefined,
        dateModified: post.updatedAt ?? post.date,
        author: post.author
          ? {
              "@type": "Person",
              name: post.author,
              ...(authorUrl ? { "@id": `${authorUrl}#person`, url: authorUrl } : {}),
              ...(post.authorRole ? { jobTitle: post.authorRole } : {}),
              ...(authorImage ? { image: authorImage } : {}),
            }
          : { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        mainEntityOfPage: { "@id": postUrl },
        url: postUrl,
        keywords: [...keywords, ...post.tags].join(", "),
        isPartOf: { "@id": `${SITE_URL}/#website` },
        inLanguage: "en",
      },
      {
        "@type": "WebPage",
        "@id": postUrl,
        url: postUrl,
        name: post.title,
        description: post.metaDescription || post.description,
        isPartOf: { "@id": `${SITE_URL}/#website` },
        primaryImageOfPage: { "@id": `${postUrl}#primaryimage` },
        breadcrumb: { "@id": `${postUrl}#breadcrumb` },
        inLanguage: "en",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${postUrl}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: postUrl },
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
          <aside className="blog-aside blog-aside-toc">
            <div className="blog-aside-sticky">
              {toc.length > 1 && <BlogToc items={toc} />}
            </div>
          </aside>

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
                  <img src={mediaImageAtWidth(post.authorImage, 480)} alt="" className="blog-author-avatar" />
                ) : post.author ? (
                  <span className="blog-author-avatar blog-author-initials" aria-hidden="true">{post.author.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("")}</span>
                ) : null}
                <span>By {post.authorSlug ? <Link href={`/authors/${post.authorSlug}`}>{post.author || "Codesign Forge Team"}</Link> : (post.author || "Codesign Forge Team")}</span>
              </span>
                <span> · </span>
                <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
                {post.updatedAt && post.updatedAt.slice(0, 10) !== post.date && (
                  <>
                    <span> · </span>
                    <span>Updated <time dateTime={post.updatedAt.slice(0, 10)}>{formatBlogDate(post.updatedAt.slice(0, 10))}</time></span>
                  </>
                )}
                {post.reviewer && post.lastReviewedAt && (
                  <>
                    <span> · </span>
                    <span>Reviewed by {post.reviewer} on <time dateTime={post.lastReviewedAt.slice(0, 10)}>{formatBlogDate(post.lastReviewedAt.slice(0, 10))}</time></span>
                  </>
                )}
                <span> · {getReadMinutes(post)} min read</span>
                {typeof views === "number" && (
                  <>
                    <span> · </span>
                    <span>{views.toLocaleString("en-US")} views</span>
                  </>
                )}
              </p>
            </header>
            {post.cover && (
              <p className="blog-article-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.cover}
                  alt={post.title}
                  decoding="async"
                  srcSet={responsiveImageSrcSet(post.cover)}
                  sizes={responsiveImageSrcSet(post.cover) ? "(max-width: 1120px) calc(100vw - 48px), 700px" : undefined}
                />
              </p>
            )}
            <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
            <CopyCodeBlocks />
            <RelatedServices
              tags={post.tags}
              services={[...(content.servicePage?.services?.items ?? []), ...(content.services?.items ?? [])]}
            />
          </article>

          <aside className="blog-aside blog-aside-cta-col">
            <div className="blog-aside-sticky">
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
