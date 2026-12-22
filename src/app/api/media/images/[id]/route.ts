import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { RESPONSIVE_IMAGE_WIDTHS } from "@/lib/responsive-image";

export const runtime = "nodejs";

const ALLOWED_WIDTHS = new Set<number>(RESPONSIVE_IMAGE_WIDTHS);

/**
 * Download filename derived from the stored MIME type (never from an
 * untrusted extension). The base name is sanitized and kept when possible.
 */
function downloadName(fileName: string, mimeType: string, width?: number) {
  const extension = mimeType === "image/jpeg" ? "jpg" : (mimeType.split("/")[1] ?? "bin");
  const base = (fileName.replace(/\.[^.]+$/, "") || "image")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .replace(/^[._-]+|[._-]+$/g, "")
    .slice(0, 80) || "image";
  return width ? `${base}-${width}w.webp` : `${base}.${extension}`;
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  const rawWidth = new URL(request.url).searchParams.get("w");
  const width = rawWidth ? Number(rawWidth) : 0;
  if (rawWidth && !ALLOWED_WIDTHS.has(width)) return new NextResponse("Bad request", { status: 400 });
  try {
    const asset = await prisma.imageAsset.findUnique({ where: { id } });
    if (!asset) return new NextResponse("Not found", { status: 404 });
    if (width) {
      // Serve a resized WebP for responsive srcsets. The URL (including ?w=)
      // is immutable, so the work happens once per size per cache.
      const resized = await sharp(asset.data).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
      return new NextResponse(new Uint8Array(resized), {
        headers: {
          "Content-Type": "image/webp",
          "Content-Disposition": `inline; filename="${downloadName(asset.fileName, "image/webp", width)}"`,
          "Content-Length": String(resized.byteLength),
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    return new NextResponse(asset.data, {
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Disposition": `inline; filename="${downloadName(asset.fileName, asset.mimeType)}"`,
        "Content-Length": String(asset.data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Image storage unavailable", { status: 503 });
  }
}
