"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { HomeNavbar } from "@/components/home/home-navbar";
import { SiteContentProvider, useSiteContent } from "@/components/home/site-content-provider";
import { ServiceContact, ServiceFooter } from "@/components/services/service-page";
import { normalizeTagList, type SiteContent } from "@/lib/site-content";
import type { BlogPost } from "@/lib/blog";

function formatBlogDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function readMinutes(post: BlogPost) {
  const text = post.bodyHtml.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  return Math.max(1, Math.round((text ? text.split(" ").length : 0) / 200));
}

function BlogPageContent({ posts, initialTag }: { posts: BlogPost[]; initialTag: string | null }) {
  const content = useSiteContent();
  const page = content.blogPage;
  const [activeFilter, setActiveFilter] = useState<string | null>(initialTag);
  const [showAll, setShowAll] = useState(false);

  const filters = useMemo(
    () => ["All", ...Array.from(new Set([...normalizeTagList(page.tags), ...posts.flatMap((post) => post.tags)])).sort()],
    [page.tags, posts],
  );
  const allFilter = filters[0];
  const selectedFilter = activeFilter && filters.includes(activeFilter) ? activeFilter : allFilter;
  const filtered = selectedFilter === allFilter ? posts : posts.filter((post) => post.tags.includes(selectedFilter));
  const visiblePosts = showAll ? filtered : filtered.slice(0, 4);

  return (
    <>
      <HomeNavbar page="blog" />
      <main className="projects-page" id="blog">
        <div className="projects-content">
          <section className="projects-hero" aria-labelledby="blog-title">
            <div className="projects-intro">
              <div className="projects-intro-copy">
                <div>
                  {page.eyebrow && <p className="blog-eyebrow">{page.eyebrow}</p>}
                  <h1 id="blog-title">{page.heading}</h1>
                  <p>{page.lede}</p>
                </div>
                <div className="projects-hero-actions">
                  <Link className="projects-primary-action" href={page.actionHref || "/booking"}>
                    <span>{page.action}</span>
                    <Image src="/assets/case-studies/1e04d.svg" alt="" width={24} height={24} />
                  </Link>
                  <span className="projects-action-divider" aria-hidden="true" />
                  <div className="projects-stat"><strong>{posts.length}</strong><span>{posts.length === 1 ? "Article" : "Articles"}</span></div>
                </div>
              </div>
              {content.video.src ? (
                <video className="projects-video" src={content.video.src} controls playsInline aria-label={content.video.title} />
              ) : (
                <div className="projects-video projects-video-placeholder" role="img" aria-label="Blog video preview" />
              )}
            </div>
          </section>

          <section className="projects-listing" aria-label="Blog articles">
            <div className="projects-filter-list" role="group" aria-label="Filter articles by tag">
              {filters.map((filter) => (
                <button
                  aria-pressed={selectedFilter === filter}
                  className={selectedFilter === filter ? "is-active" : ""}
                  key={filter}
                  onClick={() => { setActiveFilter(filter); setShowAll(false); }}
                  type="button"
                >
                  {filter}
                </button>
              ))}
            </div>

            {filtered.length ? (
              <div className="projects-grid">
                {visiblePosts.map((post) => (
                  <article className="projects-card" key={post.slug}>
                    <Link className="projects-card-open" href={`/blog/${post.slug}`} aria-label={`Read ${post.title}`}>
                      <div className="projects-card-image">
                        {post.cover ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={post.cover} alt={post.title} loading="lazy" />
                        ) : (
                          <span className="grid h-full w-full place-items-center bg-primary/10 text-2xl font-bold text-primary" aria-hidden="true">CF</span>
                        )}
                      </div>
                      <div className="projects-card-copy">
                        <h2>{post.title}</h2>
                        {post.description && <p>{post.description}</p>}
                        <p className="blog-card-meta">
                          <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
                          <span> · {readMinutes(post)} min read</span>
                        </p>
                        {post.tags.length > 0 && (
                          <div className="projects-card-tags">
                            {post.tags.map((tag) => <span className="projects-card-category" key={tag}>{tag}</span>)}
                          </div>
                        )}
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <p className="projects-empty">No articles under this tag yet. Check back soon.</p>
            )}

            {!showAll && filtered.length > visiblePosts.length && (
              <button className="projects-show-more" onClick={() => setShowAll(true)} type="button">
                <span>Show More</span>
                <Image src="/assets/case-studies/1e04d.svg" alt="" width={16} height={16} />
              </button>
            )}
          </section>
        </div>
      </main>
      <ServiceContact />
      <ServiceFooter />
    </>
  );
}

export function BlogPageView({ content, posts, initialTag }: { content: SiteContent; posts: BlogPost[]; initialTag: string | null }) {
  return (
    <SiteContentProvider content={content}>
      <BlogPageContent posts={posts} initialTag={initialTag} />
    </SiteContentProvider>
  );
}
