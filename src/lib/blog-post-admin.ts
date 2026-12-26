import { z } from "zod";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

/** Shared server-side validation for creating and updating blog posts. */
export const blogPostSchema = z.object({
  slug: z.string().trim().max(120).optional(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(500).default(""),
  tags: z.string().trim().max(300).default(""),
  cover: z.string().trim().max(1000).default(""),
  author: z.string().trim().max(120).default(""),
  authorImage: z.string().trim().max(1000).default(""),
  authorId: z.string().trim().max(64).optional(),
  bodyHtml: z.string().min(10).max(200_000),
  published: z.boolean().default(true),
  seoTitle: z.string().trim().max(120).default(""),
  metaDescription: z.string().trim().max(300).default(""),
  primaryKeyword: z.string().trim().max(100).default(""),
  secondaryKeywords: z.string().trim().max(300).default(""),
  searchIntent: z.string().trim().max(40).default(""),
  reviewer: z.string().trim().max(120).default(""),
  lastReviewedAt: z.string().trim().max(40).optional(),
});

export type BlogPostAdminInput = z.infer<typeof blogPostSchema>;

/** Validates the author relation and review date, then shapes the Prisma write. */
export async function blogPostWriteData(input: BlogPostAdminInput, slug: string, extra: { draftExpiresAt: Date | null }, db: Prisma.TransactionClient = prisma) {
  const { authorId, lastReviewedAt, ...rest } = input;
  let reviewedAt: Date | null = null;
  if (lastReviewedAt) {
    const parsed = new Date(lastReviewedAt);
    if (Number.isNaN(parsed.getTime())) return { error: "Last reviewed date is invalid." as const };
    reviewedAt = parsed;
  }
  if (authorId) {
    const author = await db.author.findUnique({ where: { id: authorId }, select: { id: true } });
    if (!author) return { error: "Author profile not found." as const };
  }
  return {
    data: {
      ...rest,
      slug,
      authorId: authorId || null,
      lastReviewedAt: reviewedAt,
      draftExpiresAt: extra.draftExpiresAt,
    },
  };
}
