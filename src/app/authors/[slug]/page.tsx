import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider } from "@/components/home/site-content-provider";
import { ServiceFooter } from "@/components/services/service-page";
import { BlogCard } from "@/components/blog/blog-card";
import { absoluteUrl, getAuthorBySlug } from "@/lib/authors";
import { getBlogPosts } from "@/lib/blog";
import { getWebsiteContent } from "@/lib/website-content";
import { pageMetadata, SITE_URL } from "@/lib/seo";

export const revalidate = 60;

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) return { title: "Author Not Found | Codesign Forge" };
  return pageMetadata({
    title: `${author.name}${author.role ? ` - ${author.role}` : ""} | Codesign Forge`,
    description: author.bio.slice(0, 160) || `Articles written by ${author.name} at Codesign Forge.`,
    path: `/authors/${author.slug}`,
  });
}

export default async function AuthorPage({ params }: PageProps) {
  const { slug } = await params;
  const [author, content, posts] = await Promise.all([getAuthorBySlug(slug), getWebsiteContent(), getBlogPosts()]);
  if (!author) notFound();

  const authorPosts = posts.filter((post) => post.authorSlug === slug);
  const authorUrl = `${SITE_URL}/authors/${author.slug}`;
  const sameAs = [author.website, ...author.socials.map((social) => social.url)].filter(Boolean);
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": `${authorUrl}#person`,
    name: author.name,
    url: authorUrl,
    ...(author.role ? { jobTitle: author.role } : {}),
    ...(author.bio ? { description: author.bio } : {}),
    ...(author.image ? { image: absoluteUrl(author.image, SITE_URL) } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    worksFor: { "@id": `${SITE_URL}/#organization` },
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${authorUrl}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
      { "@type": "ListItem", position: 3, name: author.name, item: authorUrl },
    ],
  };

  return (
    <SiteContentProvider content={content}>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify([personJsonLd, breadcrumbJsonLd]) }}
      />
      <HomeNavbar page="blog" />
      <main className="author-page">
        <div className="author-container">
          <nav className="author-breadcrumb" aria-label="Breadcrumb">
            <Link href="/blog">Blog</Link>
            <span aria-hidden="true">/</span>
            <span>{author.name}</span>
          </nav>
          <header className="author-hero">
            {author.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={author.image} alt={author.name} width={112} height={112} />
            ) : (
              <span className="author-avatar-fallback" aria-hidden="true">{author.name.slice(0, 2).toUpperCase()}</span>
            )}
            <div>
              <h1>{author.name}</h1>
              {author.role && <p className="author-role">{author.role}</p>}
              {author.bio && <p className="author-bio">{author.bio}</p>}
              {(author.website || author.socials.length > 0) && (
                <div className="author-links">
                  {author.website && <a href={author.website} target="_blank" rel="me noopener noreferrer">Website ↗</a>}
                  {author.socials.map((social) => (
                    <a key={social.url} href={social.url} target="_blank" rel="me noopener noreferrer">{social.label || new URL(social.url).hostname} ↗</a>
                  ))}
                </div>
              )}
            </div>
          </header>
          <section aria-labelledby="author-posts-title">
            <h2 id="author-posts-title" className="author-posts-title">Articles by {author.name} ({authorPosts.length})</h2>
            {authorPosts.length ? (
              <div className="blog-grid">
                {authorPosts.map((post) => <BlogCard key={post.slug} post={post} />)}
              </div>
            ) : (
              <p className="blog-empty">No published articles yet.</p>
            )}
          </section>
        </div>
      </main>
      <ServiceFooter />
    </SiteContentProvider>
  );
}
