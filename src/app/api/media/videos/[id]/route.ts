import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Video not found." }, { status: 404 });
  try {
    const video = await prisma.videoAsset.findUnique({ where: { id } });
    if (!video) return NextResponse.json({ error: "Video not found." }, { status: 404 });
    const size = video.data.byteLength;
    const range = _request.headers.get("range");
    const headers = new Headers({
      "Content-Type": video.mimeType,
      "Content-Disposition": `inline; filename="${video.fileName}"`,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
    });
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2])) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      let end = match[2] && match[1] ? Number(match[2]) : size - 1;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) {
        return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
      }
      end = Math.min(end, size - 1);
      const chunk = video.data.subarray(start, end + 1);
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
      headers.set("Content-Length", String(chunk.byteLength));
      return new Response(chunk, { status: 206, headers });
    }
    headers.set("Content-Length", String(size));
    return new Response(video.data, { headers });
  } catch {
    return NextResponse.json({ error: "Video storage is unavailable." }, { status: 503 });
  }
}
