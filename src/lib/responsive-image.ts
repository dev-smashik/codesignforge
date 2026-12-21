/**
 * Widths the public media endpoint can resize to (`?w=`). Keep in sync with
 * src/app/api/media/images/[id]/route.ts - it imports this list.
 */
export const RESPONSIVE_IMAGE_WIDTHS = [480, 960, 1440] as const;

const MEDIA_IMAGE = /^\/api\/media\/images\/([0-9a-f-]{36})$/i;

/**
 * srcset for images stored in the site's media library. External URLs and
 * other paths have no resizing endpoint, so they keep a plain src.
 */
/** A single resized variant for small fixed-size images (e.g. avatars). */
export function mediaImageAtWidth(src: string | undefined, width: (typeof RESPONSIVE_IMAGE_WIDTHS)[number]): string | undefined {
  if (!src) return undefined;
  const match = src.match(MEDIA_IMAGE);
  return match ? `/api/media/images/${match[1]}?w=${width}` : src;
}

export function responsiveImageSrcSet(src?: string): string | undefined {
  if (!src) return undefined;
  const match = src.match(MEDIA_IMAGE);
  if (!match) return undefined;
  return RESPONSIVE_IMAGE_WIDTHS.map((width) => `/api/media/images/${match[1]}?w=${width} ${width}w`).join(", ");
}
