import { prisma } from "@/lib/prisma";

export type AuthorSocial = { label: string; url: string };

/** Only absolute http(s) links are kept - never render unverified or unsafe URLs. */
export function parseAuthorSocials(value: unknown): AuthorSocial[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const record = item as Record<string, unknown>;
    const url = String(record.url ?? "").trim();
    if (!/^https?:\/\//i.test(url)) return [];
    return [{ label: String(record.label ?? "").trim(), url }];
  });
}

export async function getAuthors() {
  return prisma.author.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { posts: true } } },
  });
}

export async function getAuthorBySlug(slug: string) {
  const author = await prisma.author.findUnique({ where: { slug } });
  if (!author) return null;
  return { ...author, socials: parseAuthorSocials(author.socials) };
}

export function absoluteUrl(value: string, siteUrl: string) {
  if (!value) return "";
  return value.startsWith("http") ? value : `${siteUrl}${value.startsWith("/") ? value : `/${value}`}`;
}
