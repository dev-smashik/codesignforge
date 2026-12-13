import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPost, getBlogPosts } from "@/lib/blog";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import { pageMetadata, SITE_URL } from "@/lib/seo";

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
  });
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const [content, post] = await Promise.all([getWebsiteContent(), getBlogPost(slug)]);
  if (!post) notFound();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.date,
        author: { "@id": `${SITE_URL}/#organization` },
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
      <HomeNavbar page="about" />
      <main className="blog-page">
        <article className="blog-article">
          <header className="blog-article-header">
            <p className="blog-eyebrow">
              <Link href="/blog">← Blog</Link>
              {post.tags.length > 0 && <span> · {post.tags.join(", ")}</span>}
            </p>
            <h1>{post.title}</h1>
            <p className="blog-article-meta">
              <time dateTime={post.date}>{new Date(`${post.date}T00:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</time>
              <span> · Codesign Forge Team</span>
            </p>
          </header>
          <div className="blog-article-body" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(post.bodyHtml) }} />
          <footer className="blog-article-footer">
            <h2>Have a project in mind?</h2>
            <p>Subscriptions start at $2,900/month, fixed projects from $15k, and smaller tasks from $2K. Tell us what you are building.</p>
            <Link className="blog-cta" href="/contact">Start a project →</Link>
          </footer>
        </article>
      </main>
      <ServiceFooter />
    </SiteContentProvider>
  );
}
