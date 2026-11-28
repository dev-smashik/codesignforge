import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

function videoTypeFromSignature(bytes: Uint8Array) {
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === "ftyp") return "video/mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  if (bytes.length >= 4 && String.fromCharCode(...bytes.slice(0, 4)) === "OggS") return "video/ogg";
  return null;
}

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_VIDEO_BYTES + 1024 * 1024) return NextResponse.json({ error: "Video must be 50 MB or smaller." }, { status: 413 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Choose a valid video file." }, { status: 400 }); }
  const file = form.get("video");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose a video file first." }, { status: 400 });
  if (file.size > MAX_VIDEO_BYTES) return NextResponse.json({ error: "Video must be 50 MB or smaller." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = videoTypeFromSignature(bytes);
  if (!mimeType) return NextResponse.json({ error: "Use an MP4, WebM, or Ogg video file." }, { status: 415 });

  const id = randomUUID();
  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || `intro-video.${mimeType.split("/")[1]}`;
  try {
    await prisma.videoAsset.create({ data: { id, fileName, mimeType, data: bytes } });
    return NextResponse.json({ src: `/api/media/videos/${id}`, fileName, size: file.size });
  } catch (error) {
    console.error("Could not store uploaded video.", error);
    return NextResponse.json({ error: "Could not save the video. Check the database connection and apply migrations." }, { status: 503 });
  }
}
