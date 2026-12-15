import Link from "next/link";
import { getReadMinutes, type BlogPost } from "@/lib/blog";

export function formatBlogDate(date: string) {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="blog-card">
      {post.cover && (
        <span className="blog-card-cover">
          {/* plain img: covers come from frontmatter and may be external URLs */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.cover} alt={post.title} loading="lazy" />
        </span>
      )}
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
