import { z } from "zod";
import { slugify } from "@/lib/blog-admin";

const httpUrl = z.string().trim().max(500).refine(
  (value) => value === "" || /^https?:\/\//i.test(value),
  "Use a full http(s) URL.",
);

const socialUrl = z.string().trim().min(1).max(500).refine(
  (value) => /^https?:\/\//i.test(value),
  "Social links must be full http(s) URLs.",
);

const imageUrl = z.string().trim().max(1000).refine(
  (value) => value === "" || value.startsWith("/") || /^https?:\/\//i.test(value),
  "Use an image path or http(s) URL.",
);

/** Author profile input, shared by the create and update routes. */
export const authorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).default(""),
  bio: z.string().trim().max(2000).default(""),
  image: imageUrl.default(""),
  website: httpUrl.default(""),
  socials: z.array(z.object({
    label: z.string().trim().max(40).default(""),
    url: socialUrl,
  })).max(8).default([]),
});

export type AuthorAdminInput = z.infer<typeof authorSchema>;

export function authorSlugFor(input: AuthorAdminInput) {
  return slugify(input.slug?.trim() ? input.slug : input.name);
}
