import Link from "next/link";
import { getReadMinutes, type BlogPost } from "@/lib/blog";

export function formatBlogDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

const FALLBACK_GRADIENTS = [
  "linear-gradient(135deg,#14100e,#5a2413)",
  "linear-gradient(135deg,#dc532c,#8f2f16)",
  "linear-gradient(135deg,#262626,#dc532c)",
  "linear-gradient(135deg,#3d1408,#14100e)",
];

/** Every card gets a visual: the post cover, or a branded generated panel. */
export function BlogCover({ post, large = false }: { post: BlogPost; large?: boolean }) {
  if (post.cover) {
    return (
      <span className="blog-card-cover">
        {/* plain img: covers come from frontmatter/admin and may be external URLs */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.cover} alt={post.title} loading={large ? "eager" : "lazy"} />
      </span>
    );
  }
  const hash = [...post.slug].reduce((a, c) => a + c.charCodeAt(0), 0);
  const label = post.tags[0] ?? "Codesign Forge";
  return (
    <span
      className="blog-card-cover blog-card-cover-fallback"
      style={{ background: FALLBACK_GRADIENTS[hash % FALLBACK_GRADIENTS.length] }}
      aria-hidden="true"
    >
      <span className="blog-cover-fallback-label">{label}</span>
      <span className="blog-cover-fallback-mark">CF</span>
    </span>
  );
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="blog-card">
      <BlogCover post={post} />
      <span className="blog-card-body">
        {post.tags.length > 0 && (
          <span className="blog-tag-row">
            {post.tags.map((tag) => (
              <span key={tag} className="blog-tag">{tag}</span>
            ))}
          </span>
        )}
        <span className="blog-card-title">{post.title}</span>
        <span className="blog-card-desc">{post.description}</span>
        <span className="blog-card-meta">
          <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
          <span> · {getReadMinutes(post)} min read</span>
        </span>
      </span>
    </Link>
  );
}
