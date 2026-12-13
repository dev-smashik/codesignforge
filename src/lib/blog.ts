import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  cover?: string;
  bodyHtml: string;
};

const BLOG_DIR = join(process.cwd(), "src/content/blog");

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  if (!raw.startsWith("---")) return { data: {}, body: raw };
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { data: {}, body: raw };
  const block = raw.slice(3, end);
  const body = raw.slice(end + 4).trim();
  const data: Record<string, string> = {};
  for (const line of block.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
    if (key) data[key] = value;
  }
  return { data, body };
}

export async function getBlogPosts(): Promise<BlogPost[]> {
  let files: string[];
  try {
    files = await readdir(BLOG_DIR);
  } catch {
    return [];
  }
  const posts: BlogPost[] = [];
  for (const file of files.filter((f) => f.endsWith(".md")).sort()) {
    const raw = await readFile(join(BLOG_DIR, file), "utf8");
    const { data, body } = parseFrontmatter(raw);
    const slug = file.replace(/\.md$/, "");
    if (!data.title) continue;
    posts.push({
      slug,
      title: data.title,
      description: data.description ?? "",
      date: data.date ?? "",
      tags: (data.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
      cover: data.cover || undefined,
      bodyHtml: body,
    });
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  const posts = await getBlogPosts();
  return posts.find((p) => p.slug === slug) ?? null;
}
