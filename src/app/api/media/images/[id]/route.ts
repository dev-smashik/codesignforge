import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Not found", { status: 404 });
  try {
    const asset = await prisma.imageAsset.findUnique({ where: { id } });
    if (!asset) return new NextResponse("Not found", { status: 404 });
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
