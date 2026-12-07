import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { MAX_VIDEO_BYTES, safeVideoFileName, videoTypeFromSignature } from "@/lib/video-upload";

export const runtime = "nodejs";

// Hosting proxies (cPanel/Apache, nginx) often reject request bodies above 1 MB,
// which breaks a 50 MB intro-video upload with a plain-text "Request Entity Too
// Large" page. The admin sends the video in small chunks instead so every request
// stays under those limits; the pieces are reassembled here before being stored.
const MAX_CHUNK_BYTES = 2 * 1024 * 1024;
const MAX_CHUNKS = 256;
const UPLOAD_ROOT = join(tmpdir(), "codesign-video-uploads");
const STALE_UPLOAD_MS = 60 * 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function removeStaleUploads() {
  let entries: string[];
  try { entries = await readdir(UPLOAD_ROOT); } catch { return; }
  await Promise.all(entries.map(async (entry) => {
    const dir = join(UPLOAD_ROOT, entry);
    try {
      const info = await stat(dir);
      if (Date.now() - info.mtimeMs > STALE_UPLOAD_MS) await rm(dir, { recursive: true, force: true });
    } catch { /* another request may have cleaned it up already */ }
  }));
}

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Choose a valid video file." }, { status: 400 }); }

  const uploadId = String(form.get("uploadId") ?? "");
  const index = Number(form.get("index"));
  const total = Number(form.get("total"));
  const declaredName = String(form.get("fileName") ?? "");
  const chunk = form.get("chunk");

  if (!UUID_PATTERN.test(uploadId)) return NextResponse.json({ error: "Invalid upload id." }, { status: 400 });
  if (!Number.isInteger(index) || !Number.isInteger(total) || index < 0 || index >= total || total < 1 || total > MAX_CHUNKS) {
    return NextResponse.json({ error: "Invalid chunk range." }, { status: 400 });
  }
  if (!(chunk instanceof File) || chunk.size === 0) return NextResponse.json({ error: "Empty video chunk." }, { status: 400 });
  if (chunk.size > MAX_CHUNK_BYTES) return NextResponse.json({ error: "Video chunk is too large." }, { status: 413 });

  if (index === 0) await removeStaleUploads();
  const uploadDir = join(UPLOAD_ROOT, uploadId);
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, `${index}.part`), new Uint8Array(await chunk.arrayBuffer()));

  const received = (await readdir(uploadDir)).filter((name) => name.endsWith(".part")).length;
  if (received < total) return NextResponse.json({ received, total });

  const parts: Buffer[] = [];
  let size = 0;
  for (let partIndex = 0; partIndex < total; partIndex += 1) {
    const data = await readFile(join(uploadDir, `${partIndex}.part`));
    size += data.length;
    if (size > MAX_VIDEO_BYTES) {
      await rm(uploadDir, { recursive: true, force: true });
      return NextResponse.json({ error: "Video must be 50 MB or smaller." }, { status: 413 });
    }
    parts.push(data);
  }
  const bytes = Buffer.concat(parts);
  await rm(uploadDir, { recursive: true, force: true });

  const mimeType = videoTypeFromSignature(bytes);
  if (!mimeType) return NextResponse.json({ error: "Use an MP4, WebM, or Ogg video file." }, { status: 415 });

  const id = randomUUID();
  const fileName = safeVideoFileName(declaredName, mimeType);
  try {
    await prisma.videoAsset.create({ data: { id, fileName, mimeType, data: bytes } });
    return NextResponse.json({ src: `/api/media/videos/${id}`, fileName, size });
  } catch (error) {
    console.error("Could not store uploaded video.", error);
    return NextResponse.json({ error: "Could not save the video. Check the database connection and apply migrations." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const uploadId = new URL(request.url).searchParams.get("uploadId") ?? "";
  if (!UUID_PATTERN.test(uploadId)) return NextResponse.json({ error: "Invalid upload id." }, { status: 400 });
  await rm(join(UPLOAD_ROOT, uploadId), { recursive: true, force: true });
  return NextResponse.json({ ok: true });
}
