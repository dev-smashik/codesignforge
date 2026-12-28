import "server-only";
import { getWebsiteContent } from "@/lib/website-content";
import { normalizeBrandPrimary } from "@/lib/brand-colors";

// Website content is already deduplicated per request. Keep its request-time
// loader outside Next's persistent cache, which cannot call connection().
export async function getBrandPrimary() {
  const content = await getWebsiteContent();
  return normalizeBrandPrimary(content.brandColors?.primary);
}
