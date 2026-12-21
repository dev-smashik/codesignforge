import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/prisma";
import { RESPONSIVE_IMAGE_WIDTHS } from "@/lib/responsive-image";

export const runtime = "nodejs";

const ALLOWED_WIDTHS = new Set<number>(RESPONSIVE_IMAGE_WIDTHS);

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
          "Content-Length": String(resized.byteLength),
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
    return new NextResponse(asset.data, {
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Length": String(asset.data.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Image storage unavailable", { status: 503 });
  }
}
