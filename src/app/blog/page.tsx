import type { Metadata } from "next";
import { BlogPageView } from "@/components/blog/blog-page";
import { getWebsiteContent } from "@/lib/website-content";
import { getBlogPosts } from "@/lib/blog";
import { pageMetadata, SITE_URL } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const content = await getWebsiteContent();
  return pageMetadata({
    title: "Blog | Codesign Forge",
    description: content.blogPage.lede || "Practical guides on UI/UX design pricing, SaaS product timelines, Webflow vs custom development, and building digital products that grow.",
    path: "/blog",
  });
}

type PageProps = { searchParams: Promise<{ tag?: string }> };

export default async function BlogPage({ searchParams }: PageProps) {
  const { tag } = await searchParams;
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
    <>
      <script
        type="application/ld+json"
        // eslint-disable-next-line react/no-danger
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <BlogPageView content={content} posts={posts} initialTag={tag ?? null} />
    </>
  );
}
