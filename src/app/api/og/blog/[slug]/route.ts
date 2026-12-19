import { NextResponse } from "next/server";
import sharp from "sharp";
import { getBlogPost } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";

export const runtime = "nodejs";

const FALLBACK_URL = `${SITE_URL}/opengraph-image`;

async function fallbackImage(): Promise<NextResponse> {
  try {
    const res = await fetch(FALLBACK_URL);
    if (res.ok) {
      return new NextResponse(await res.arrayBuffer(), {
        headers: {
          "Content-Type": res.headers.get("content-type") ?? "image/png",
          "Cache-Control": "public, max-age=300, s-maxage=3600",
        },
      });
    }
  } catch {
    // Fall through to a redirect when the default image cannot be fetched.
  }
  return NextResponse.redirect(FALLBACK_URL, 307);
}

/**
 * Link-preview image for a blog post: the uploaded cover converted to a
 * 1200x630 JPEG. Covers are often WebP, which WhatsApp and some other
 * previewers refuse, so they always get a JPEG here.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getBlogPost(slug);
  if (!post?.cover) return fallbackImage();
  const coverUrl = post.cover.startsWith("http") ? post.cover : `${SITE_URL}${post.cover}`;
  try {
    const res = await fetch(coverUrl);
    if (!res.ok) return fallbackImage();
    const jpeg = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize(1200, 630, { fit: "cover" })
      .flatten({ background: "#14100e" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toBuffer();
    return new NextResponse(new Uint8Array(jpeg), {
      headers: {
        "Content-Type": "image/jpeg",
        "Content-Length": String(jpeg.byteLength),
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return fallbackImage();
  }
}
