import "server-only";
import { unstable_cache } from "next/cache";
import { getWebsiteContent } from "@/lib/website-content";
import { normalizeBrandPrimary } from "@/lib/brand-colors";

export const getBrandPrimary = unstable_cache(async () => {
  const content = await getWebsiteContent();
  return normalizeBrandPrimary(content.brandColors?.primary);
}, ["site-brand-primary"], { tags: ["site-brand-primary"], revalidate: 60 });
